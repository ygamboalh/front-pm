function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Agrupa variantes como "Zapatos de mujer", "Zapatos de niño" y "Zapatos de
 * hombre" bajo un mismo tipo ("zapato"), para que las recomendaciones no
 * muestren varios artículos del mismo tipo uno detrás de otro.
 */
export function productTypeKey(product) {
  const category = normalizeText(product?.category);
  if (!category) return 'otros';

  const first = category.split(/[\s/-]+/).filter(Boolean)[0] || 'otros';
  if (first.length > 3 && first.endsWith('s')) return first.slice(0, -1);
  return first;
}

function hasAvailableUnits(product) {
  const quantity = Number(product?.availableQuantity ?? product?.quantity ?? 0);
  return quantity > 0;
}

/**
 * Elige hasta `limit` productos variados por tipo, alternando entre tipos
 * (round-robin). Nunca coloca dos productos del mismo tipo consecutivos; si ya
 * no quedan otros tipos para alternar, se detiene antes de repetir.
 */
export function pickRecommendedProducts(products = [], limit = 8) {
  const max = Math.max(0, Math.floor(Number(limit) || 0));
  if (!Array.isArray(products) || products.length === 0 || max === 0) return [];

  const buckets = new Map();

  for (const product of products) {
    const key = productTypeKey(product);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(product);
  }

  for (const bucket of buckets.values()) {
    // Estable: mantiene el orden original dentro de cada tipo, pero pone
    // primero los productos con unidades disponibles.
    bucket.sort((left, right) => Number(hasAvailableUnits(right)) - Number(hasAvailableUnits(left)));
  }

  const typeOrder = [...buckets.keys()];
  const cursors = new Map(typeOrder.map((key) => [key, 0]));
  const picked = [];
  let lastType = null;

  while (picked.length < max) {
    let added = false;

    for (const type of typeOrder) {
      if (picked.length >= max) break;
      if (type === lastType) continue;

      const bucket = buckets.get(type);
      const index = cursors.get(type);
      if (index >= bucket.length) continue;

      picked.push(bucket[index]);
      cursors.set(type, index + 1);
      lastType = type;
      added = true;
    }

    if (!added) break;
  }

  return picked;
}
