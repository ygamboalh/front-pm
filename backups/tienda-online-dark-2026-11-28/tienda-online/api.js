import { API_URL } from '@/shared/api/strapiClient';
import { formatNumber } from '@/shared/lib/formatters';

export function resolveStoreImage(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function normalizeWhatsAppNumber(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function getYouTubeId(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;

  const patterns = [
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/i,
    /youtu\.be\/([A-Za-z0-9_-]{11})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }

  return null;
}

export function buildWhatsAppLink(number, product) {
  const digits = normalizeWhatsAppNumber(number);
  if (!digits) return null;

  const message = `Hola, me interesa "${product.description}" ($${formatNumber(product.price)}). ¿Sigue disponible?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function storefrontGroupKey(product) {
  return [
    product.status,
    product.category,
    product.description,
    product.price,
    product.image ?? '',
    product.videoUrl ?? '',
  ].join('|');
}

/**
 * Agrupa unidades idénticas para la tienda pública. Cada unidad sigue siendo
 * un producto independiente en el panel; aquí solo se presenta como una
 * tarjeta con la cantidad disponible.
 */
export function groupStorefrontProducts(products) {
  const groups = new Map();

  for (const product of products) {
    const key = storefrontGroupKey(product);
    const group = groups.get(key);

    if (group) {
      group.quantity += 1;
    } else {
      groups.set(key, { ...product, quantity: 1 });
    }
  }

  return [...groups.values()];
}

export async function fetchStorefront() {
  const response = await fetch(`${API_URL}/api/storefront`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`No se pudo cargar la tienda (${response.status})`);
  }

  const data = await response.json();

  return {
    whatsappNumber: data?.whatsappNumber ?? '',
    transferPercent: Number(data?.transferPercent) || 0,
    categories: Array.isArray(data?.categories) ? data.categories : [],
    available: Array.isArray(data?.available) ? data.available : [],
    coming: Array.isArray(data?.coming) ? data.coming : [],
  };
}
