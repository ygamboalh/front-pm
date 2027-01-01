import { API_URL, strapiClient } from '@/shared/api/strapiClient';
import { formatNumber } from '@/shared/lib/formatters';
import { resolveProductPricing } from './pricing';

export function resolveStoreImage(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function normalizeWhatsAppNumber(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function storeProductPath(id) {
  return `/tienda-online/producto/${encodeURIComponent(String(id ?? ''))}`;
}

const STORE_PUBLIC_URL = (
  import.meta.env.VITE_STORE_PUBLIC_URL || 'https://www.pm-niquero.com'
).replace(/\/+$/, '');

export function storeSharePath(publicCode) {
  return `/p/${encodeURIComponent(String(publicCode ?? ''))}`;
}

export function storeShareUrl(publicCode) {
  if (!publicCode) return null;
  return `${STORE_PUBLIC_URL}${storeSharePath(publicCode)}`;
}

export function buildStoreProductShareMessage(product, link) {
  const category = String(product?.category || '').trim() || 'Productos';
  const coming =
    product?.status === 'coming' ||
    product?.productStatus === 'coming' ||
    ['Comprado', 'Enviado'].includes(product?.status);
  const availability = coming ? 'Próximamente' : 'Disponible ahora';
  const url =
    link ||
    (product?.publicCode ? storeShareUrl(product.publicCode) : '') ||
    '';

  return [
    'Primera Mano Niquero',
    `${category} - ${availability}`,
    url,
  ]
    .filter(Boolean)
    .join('\n');
}

function normalizeResourceKey(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function singularToken(token) {
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

function keyTokens(value) {
  return normalizeResourceKey(value)
    .split(' ')
    .filter((token) => token && token !== 'de' && token !== 'del')
    .map(singularToken);
}

/**
 * Busca la imagen de la carpeta "resources" que mejor representa una categoría.
 * Las imágenes se nombran por tipo de artículo (zapato-hombre, powerbank, etc.),
 * así que se comparan sus palabras con las de la categoría.
 */
export function findCategoryResource(category, resources = []) {
  const categoryTokens = keyTokens(category);
  if (categoryTokens.length === 0) return null;

  const categoryKey = normalizeResourceKey(category);
  const hintTokens = categoryKey.includes('bateria') ? ['powerbank'] : [];

  let best = null;
  let bestScore = 0;

  for (const resource of resources) {
    const resourceTokens = keyTokens(resource?.name);
    if (resourceTokens.length === 0) continue;

    let score = 0;

    if (
      hintTokens.length > 0 &&
      resourceTokens.every((token) => hintTokens.includes(token))
    ) {
      score = 100;
    } else if (resourceTokens.every((token) => categoryTokens.includes(token))) {
      score =
        resourceTokens.length * 2 +
        (resourceTokens.length === categoryTokens.length ? 1 : 0);
    }

    if (score > bestScore) {
      bestScore = score;
      best = resource;
    }
  }

  return best;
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

export function buildProductWhatsAppMessage(product) {
  const pricing = resolveProductPricing(product);
  const localPrice =
    Number(pricing.localPrice) > 0 ? pricing.localPrice : pricing.finalPrice;

  return `Hola, me interesa "${product.description}" ($${formatNumber(localPrice)}). ¿Sigue disponible?`;
}

export function buildWhatsAppLink(number, product) {
  const digits = normalizeWhatsAppNumber(number);
  if (!digits) return null;

  const message = buildProductWhatsAppMessage(product);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function normalizeGroupText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[-–—]+$/, '')
    .trim();
}

export function storefrontGroupKey(product) {
  // Se agrupan las unidades que representan el mismo artículo: mismo estado,
  // categoría, nombre, precio y descuento. La imagen o el video pueden repetirse
  // con archivos distintos y no deben separar el artículo.
  return [
    product.status,
    normalizeGroupText(product.category),
    normalizeGroupText(product.description),
    normalizeGroupText(product.condition),
    Number(product.price) || 0,
    Number(product.outPrice) || 0,
    Number(product.discountPercent) || 0,
    product.inDiscount ? 1 : 0,
    product.freeShipping ? 1 : 0,
  ].join('|');
}

/**
 * Agrupa unidades idénticas para la tienda pública. Cada unidad sigue siendo
 * un producto independiente en el panel; aquí solo se presenta como una
 * tarjeta con la cantidad disponible y los ids reales de sus unidades.
 */
export function groupStorefrontProducts(products) {
  const groups = new Map();

  for (const product of products) {
    const key = storefrontGroupKey(product);
    const group = groups.get(key);
    const reserved = Boolean(product.reserved);

    if (group) {
      group.quantity += 1;
      group.unitIds.push(product.id);
      if (!reserved) group.availableQuantity += 1;
    } else {
      groups.set(key, {
        ...product,
        quantity: 1,
        unitIds: [product.id],
        availableQuantity: reserved ? 0 : 1,
      });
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
    generalMessage: data?.generalMessage ?? '',
    transferPercent: Number(data?.transferPercent) || 0,
    localDeliveryTax: Number(data?.localDeliveryTax) || 0,
    localFarDeliveryTax: Number(data?.localFarDeliveryTax) || 0,
    farDeliveryTax: Number(data?.farDeliveryTax) || 0,
    categories: Array.isArray(data?.categories) ? data.categories : [],
    resources: Array.isArray(data?.resources) ? data.resources : [],
    available: Array.isArray(data?.available) ? data.available : [],
    coming: Array.isArray(data?.coming) ? data.coming : [],
  };
}

export async function registerStoreClient(formData) {
  const { data } = await strapiClient.post('/api/clients/register', formData);
  return data?.data ?? null;
}

export async function updateStoreProfile(formData) {
  const { data } = await strapiClient.put('/api/clients/me', formData);
  return data?.data ?? null;
}

export async function fetchStoreHistory() {
  const { data } = await strapiClient.get('/api/clients/me/history');

  return data?.data ?? { encargos: [], purchases: [] };
}

export async function cancelStoreRequest({ type, documentId }) {
  const { data } = await strapiClient.post('/api/clients/me/cancel', {
    type,
    documentId,
  });

  return data?.data ?? null;
}

export async function cancelOrderItem({ documentId, itemIndex }) {
  const { data } = await strapiClient.post('/api/clients/me/cancel-item', {
    documentId,
    itemIndex,
  });

  return data?.data ?? null;
}
