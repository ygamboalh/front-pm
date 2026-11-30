import { strapiClient } from '@/shared/api/strapiClient';
import { uploadFile } from '@/shared/api/upload';
import { SENT_BY_OPTIONS } from '@/shared/lib/constants';

export const ENCARGAR_DEFAULT_DELIVERY_DAYS = 30;

export function normalizeShopName(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';

  return text
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split('/')[0]
    .split('.')[0]
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function resolveSentBy(value) {
  return SENT_BY_OPTIONS.includes(value) ? value : SENT_BY_OPTIONS[0];
}

export function suggestedEncargarPrice({ shopPrice, weight }, configuration) {
  const usd = Number(configuration?.usdPrice) || 0;
  const poundPrice = Number(configuration?.poundPrice) || 0;
  const cardTax = Number(configuration?.cardTax) || 0;
  const shop = Number(shopPrice) || 0;
  const pounds = Number(weight) || 0;

  if (shop <= 0 || usd <= 0) return 0;

  // (precio tienda + cardTax) convertido a CUP + peso × libra × dólar.
  const taxedShop = shop * (1 + cardTax / 100);
  return Math.round(taxedShop * usd + pounds * poundPrice * usd);
}

export async function fetchLinkPreview(url) {
  const { data } = await strapiClient.get('/api/link-preview', {
    params: { url },
    timeout: 45000,
  });

  return data?.data ?? null;
}

export async function fetchEncargars({ search = '' } = {}) {
  const params = {
    'pagination[pageSize]': 200,
    sort: 'postedDate:desc',
    'populate[0]': 'productImage',
  };

  const term = search.trim();
  if (term) {
    params['filters[$or][0][productName][$containsi]'] = term;
    params['filters[$or][1][shopName][$containsi]'] = term;
    params['filters[$or][2][productDescription][$containsi]'] = term;
    params['filters[$or][3][category][$containsi]'] = term;
  }

  const { data } = await strapiClient.get('/api/encargars', { params });

  return {
    items: data.data ?? [],
    total: data.meta?.pagination?.total ?? 0,
  };
}

export async function fetchNextEncargarId() {
  const { data } = await strapiClient.get('/api/encargars', {
    params: {
      'pagination[pageSize]': 1,
      sort: 'encargarId:desc',
      'fields[0]': 'encargarId',
    },
  });

  const last = Number(data.data?.[0]?.encargarId) || 0;
  return last + 1;
}

export async function saveEncargar({
  documentId,
  values,
  imageFile,
  importedMedia,
  removeImage = false,
  current = null,
}) {
  let imageId = current?.productImage?.id ?? null;

  if (removeImage) imageId = null;
  if (imageFile) imageId = (await uploadFile(imageFile)).id;
  else if (importedMedia?.id) imageId = importedMedia.id;

  if (!imageId) {
    throw new Error('Añade una imagen para el producto');
  }

  const payload = {
    encargarId: current?.encargarId ?? (await fetchNextEncargarId()),
    postedDate: current?.postedDate ?? new Date().toISOString(),
    shopName: values.shopName.trim(),
    productName: values.productName.trim(),
    category: values.category,
    productDescription: values.productDescription?.trim() || null,
    productLink: values.productLink.trim(),
    shopPrice: Number(values.shopPrice) || 0,
    weight: Number(values.weight) || 0,
    sentBy: resolveSentBy(values.sentBy),
    finalPrice: Math.round(Number(values.finalPrice) || 0),
    deliveredTime: Math.round(Number(values.deliveredTime) || 0),
    isActive: values.isActive !== false,
    productImage: imageId,
  };

  if (documentId) {
    const { data } = await strapiClient.put(
      `/api/encargars/${documentId}`,
      { data: payload },
      { params: { status: 'published' } },
    );

    return data.data;
  }

  const { data } = await strapiClient.post(
    '/api/encargars',
    { data: payload },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function deleteEncargar(documentId) {
  const { data } = await strapiClient.delete(`/api/encargars/${documentId}`);
  return data?.data ?? null;
}

export async function setEncargarActive({ documentId, isActive }) {
  const { data } = await strapiClient.put(
    `/api/encargars/${documentId}`,
    { data: { isActive } },
    { params: { status: 'published' } },
  );

  return data.data;
}
