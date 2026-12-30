import { strapiClient } from '@/shared/api/strapiClient';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { uploadFiles } from '@/shared/api/upload';
import { isNonCalculatedCategory } from '@/shared/lib/constants';
import { computeProductCosts, resolveProductShop } from './schema';

function toDateTime(value) {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const IN_STOCK_VENDOR_VALUES = ['En stock', 'No asignado', ''];
const IN_STOCK_FILTER = {
  'filters[takenByVendor][$in][0]': IN_STOCK_VENDOR_VALUES[0],
  'filters[takenByVendor][$in][1]': IN_STOCK_VENDOR_VALUES[1],
  'filters[takenByVendor][$in][2]': IN_STOCK_VENDOR_VALUES[2],
};
const ASSIGNED_VENDOR_FILTER = {
  'filters[takenByVendor][$notIn][0]': IN_STOCK_VENDOR_VALUES[0],
  'filters[takenByVendor][$notIn][1]': IN_STOCK_VENDOR_VALUES[1],
  'filters[takenByVendor][$notIn][2]': IN_STOCK_VENDOR_VALUES[2],
};

export function toProductPayload(values, imageIds, current) {
  const isLocal = String(values.purchaseOrigin || 'internet').trim() === 'local';
  const { totalCost, gainPlanned } = computeProductCosts(values);
  const isSold = current?.deliveredStatus === 'Vendido';
  const isReceived = values.received || current?.deliveredStatus === 'Recibido';
  const arrivalDate = values.arrivedAt || new Date().toISOString().slice(0, 10);

  return {
    productCreatedAt: toDateTime(values.productCreatedAt),
    purchaseOrigin: isLocal ? 'local' : 'internet',
    localCost: isLocal ? totalCost : 0,
    usdPrice: isLocal ? 0 : Math.round(Number(values.usdPrice) || 0),
    poundPrice: isLocal ? 0 : Number(values.poundPrice) || 0,
    shopPrice: isLocal ? 0 : Number(values.shopPrice) || 0,
    sellPrice: Math.round(Number(values.sellPrice) || 0),
    outPrice: Math.round(
      Number(values.outPrice) || Number(values.sellPrice) || 0,
    ),
    soldPrice: Math.round(Number(current?.soldPrice) || 0),
    totalCost,
    weight: isLocal ? 0 : Number(values.weight) || 0,
    soldDate:
      isSold && current?.soldDate ? current.soldDate : toDateTime(values.buyDate),
    category: values.category.trim(),
    condition: values.condition,
    buyDate: toDateTime(values.buyDate),
    gainPlanned,
    gainReal: Math.round(Number(current?.gainReal) || 0),
    gainPercent: Math.round(Number(values.gainPercent) || 30),
    discountAplicable: Math.round(Number(values.discountAplicable) || 0),
    freeShipping: Boolean(values.freeShipping),
    isInDiscount: current ? Boolean(values.isInDiscount) : false,
    productImage: imageIds,
    deliveredStatus: values.received
      ? 'Recibido'
      : current?.deliveredStatus || 'Comprado',
    shippedAt: current?.shippedAt ?? null,
    arrivedAt: isReceived ? toDateTime(arrivalDate) : current?.arrivedAt ?? null,
    videoUrl: values.videoUrl?.trim() || null,
    preAsignedTo: values.preAsignedTo?.trim() || null,
    productDescription: values.productDescription.trim(),
    productLink: values.productLink?.trim() || null,
    longDescription: values.longDescription.trim(),
    shopName: isLocal ? 'Compra local' : resolveProductShop(values),
    sentBy: values.sentBy,
    takenByVendor: current?.takenByVendor?.trim() || 'En stock',
    dateTakenByVendor: current?.dateTakenByVendor ?? null,
    dateReturnedFromVendor: current?.dateReturnedFromVendor ?? null,
  };
}

export async function fetchProductTypes() {
  const { data } = await strapiClient.get('/api/typess', {
    params: {
      'pagination[pageSize]': 100,
      sort: 'typeId:asc',
      status: 'published',
    },
  });

  return (data.data ?? [])
    .map((type) => type.description?.trim())
    .filter(Boolean);
}

export async function fetchProducts({
  page = 1,
  pageSize = 10,
  search = '',
  status = '',
  category = '',
  purchaseOrigin = '',
  stock = '',
  reserved = '',
  soldDate = '',
  sort = 'productCreatedAt:desc',
} = {}) {
  const params = {
    'pagination[page]': page,
    'pagination[pageSize]': pageSize,
    sort,
    'populate[0]': 'productImage',
    'populate[1]': 'shopping',
  };

  const term = search.trim();
  if (term) {
    params['filters[$or][0][productDescription][$containsi]'] = term;
    params['filters[$or][1][category][$containsi]'] = term;
    params['filters[$or][2][shopName][$containsi]'] = term;
    params['filters[$or][3][takenByVendor][$containsi]'] = term;
  }

  if (status) {
    if (Array.isArray(status)) {
      status.forEach((value, index) => {
        params[`filters[deliveredStatus][$in][${index}]`] = value;
      });
    } else {
      params['filters[deliveredStatus][$eq]'] = status;
    }
  }

  if (category) {
    params['filters[category][$eq]'] = category;
  }

  if (purchaseOrigin === 'internet' || purchaseOrigin === 'local') {
    params['filters[purchaseOrigin][$eq]'] = purchaseOrigin;
  }

  if (stock === 'stock') {
    Object.assign(params, IN_STOCK_FILTER);
  } else if (stock === 'vendor') {
    Object.assign(params, ASSIGNED_VENDOR_FILTER);
  } else if (stock === 'ordered') {
    params['filters[reservedForOrder][$notNull]'] = true;
  }

  if (reserved === 'reserved') {
    params['filters[reservedForOrder][$notNull]'] = true;
  }

  if (soldDate) {
    const start = new Date(`${soldDate}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      params['filters[soldDate][$gte]'] = start.toISOString();
      params['filters[soldDate][$lt]'] = end.toISOString();
    }
  }

  const { data } = await strapiClient.get('/api/products', { params });

  return {
    items: data.data ?? [],
    meta: data.meta?.pagination ?? { page, pageSize, pageCount: 1, total: 0 },
  };
}

export async function fetchPurchaseProducts() {
  const pageSize = 100;
  let page = 1;
  let pageCount = 1;
  const items = [];

  do {
    const { data } = await strapiClient.get('/api/products', {
      params: {
        'fields[0]': 'totalCost',
        'fields[1]': 'buyDate',
        'fields[2]': 'category',
        'fields[3]': 'deliveredStatus',
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
        sort: 'buyDate:asc',
      },
    });

    items.push(...(data.data ?? []));
    pageCount = data.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return items;
}

async function countProducts(filters = {}) {
  const { data } = await strapiClient.get('/api/products', {
    params: { ...filters, 'pagination[pageSize]': 1 },
  });

  return data.meta?.pagination?.total ?? 0;
}

export async function fetchProductStats(status) {
  const base = status ? { 'filters[deliveredStatus][$eq]': status } : {};

  const [total, inStock, withVendor] = await Promise.all([
    countProducts(base),
    countProducts({ ...base, ...IN_STOCK_FILTER }),
    countProducts({ ...base, ...ASSIGNED_VENDOR_FILTER }),
  ]);

  return { total, inStock, withVendor };
}

async function sumSoldProducts({ from, to }) {
  const pageSize = 100;
  let page = 1;
  let pageCount = 1;
  let count = 0;
  let amount = 0;
  let gain = 0;

  do {
    const { data } = await strapiClient.get('/api/products', {
      params: {
        'filters[deliveredStatus][$eq]': 'Vendido',
        'filters[soldDate][$gte]': from.toISOString(),
        'filters[soldDate][$lt]': to.toISOString(),
        'fields[0]': 'soldPrice',
        'fields[1]': 'gainReal',
        'fields[2]': 'category',
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
      },
    });

    for (const product of data.data ?? []) {
      if (isNonCalculatedCategory(product.category)) continue;

      count += 1;
      amount += Number(product.soldPrice) || 0;
      gain += Number(product.gainReal) || 0;
    }

    pageCount = data.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return { count, amount, gain };
}

export async function fetchSalesSummary() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [today, month] = await Promise.all([
    sumSoldProducts({ from: startOfDay, to: startOfTomorrow }),
    sumSoldProducts({ from: startOfMonth, to: startOfNextMonth }),
  ]);

  return { today, month };
}

export async function assignProductToVendor({ documentId, values, current }) {
  const sellPrice = Math.round(Number(values.sellPrice) || 0);
  const gestorMinPrice = Math.round(Number(values.gestorMinPrice) || 0);
  const totalCost = Math.round(Number(current?.totalCost) || 0);

  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        sellPrice,
        gestorMinPrice,
        gestorDocumentId: values.gestorDocumentId || '',
        gestorName: values.gestorName || values.takenByVendor?.trim() || '',
        gestorPhone: values.gestorPhone || '',
        takenByVendor: values.takenByVendor.trim(),
        dateTakenByVendor: toDateTime(values.dateTakenByVendor),
        dateReturnedFromVendor: null,
        gestorSalePrice: 0,
        gestorProfit: 0,
        gestorReservedClientDocumentId: null,
        gestorReservedClientName: null,
        gestorReservedClientPhone: null,
        gestorReservedAt: null,
        gestorReservedUntil: null,
        gainPlanned: sellPrice - totalCost,
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function returnProductFromVendor({ documentId, values, current }) {
  const sellPrice =
    values.sellPrice === undefined
      ? Math.round(Number(current?.sellPrice) || 0)
      : Math.round(Number(values.sellPrice) || 0);
  const totalCost = Math.round(Number(current?.totalCost) || 0);

  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        sellPrice,
        gainPlanned: sellPrice - totalCost,
        takenByVendor: 'En stock',
        dateTakenByVendor: null,
        dateReturnedFromVendor: toDateTime(values.dateReturnedFromVendor),
        gestorDocumentId: '',
        gestorName: '',
        gestorPhone: '',
        gestorMinPrice: 0,
        gestorSalePrice: 0,
        gestorProfit: 0,
        gestorReservedClientDocumentId: null,
        gestorReservedClientName: null,
        gestorReservedClientPhone: null,
        gestorReservedAt: null,
        gestorReservedUntil: null,
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function updateProductPrice({
  documentId,
  current,
  sellPrice,
  outPrice,
}) {
  const price = Math.round(Number(sellPrice) || 0);
  const localPrice = Math.round(
    Number(outPrice === undefined ? current?.outPrice ?? price : outPrice) || 0,
  );
  const totalCost = Math.round(Number(current?.totalCost) || 0);

  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        sellPrice: price,
        outPrice: localPrice,
        gainPlanned: Math.round(price - totalCost),
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function saveProduct({
  documentId,
  values,
  files = [],
  keepImageIds = [],
  current = null,
}) {
  const uploaded = files.length > 0 ? await uploadFiles(files) : [];
  const imageIds = [
    ...keepImageIds.map((id) => Number(id)),
    ...uploaded.map((media) => media.id),
  ];

  if (imageIds.length === 0) {
    throw new Error('El producto necesita al menos una imagen');
  }

  const payload = toProductPayload(values, imageIds, current);
  const shoppingDocumentId = isNonCalculatedCategory(values.category)
    ? ''
    : String(values.shoppingDocumentId || '').trim();

  if (shoppingDocumentId) {
    payload.shopping = { connect: [{ documentId: shoppingDocumentId }] };
  } else if (current?.shopping?.documentId) {
    payload.shopping = { disconnect: [current.shopping.documentId] };
  }

  if (documentId) {
    const { data } = await strapiClient.put(
      `/api/products/${documentId}`,
      { data: payload },
      { params: { status: 'published' } },
    );
    return data.data;
  }

  const quantity = Math.max(
    1,
    Math.min(50, Math.round(Number(values.quantity) || 1)),
  );

  if (quantity === 1) {
    const { data } = await strapiClient.post(
      '/api/products',
      { data: payload },
      { params: { status: 'published' } },
    );

    return data.data;
  }

  const created = [];
  for (let index = 0; index < quantity; index += 1) {
    try {
      const { data } = await strapiClient.post(
        '/api/products',
        { data: payload },
        { params: { status: 'published' } },
      );
      created.push(data.data);
    } catch (error) {
      if (created.length === 0) throw error;

      throw new Error(
        `Se crearon ${created.length} de ${quantity} productos. ${getApiErrorMessage(
          error,
          'No se pudo completar la creación.',
        )}`,
      );
    }
  }

  return created;
}

export async function markProductSold({
  documentId,
  current,
  soldPrice,
  cost,
  soldToClient = '',
}) {
  const price = Math.round(
    Number(soldPrice === undefined ? current?.sellPrice : soldPrice) || 0,
  );
  const totalCost = Math.round(Number(cost ?? current?.totalCost) || 0);

  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        deliveredStatus: 'Vendido',
        soldDate: new Date().toISOString(),
        soldPrice: price,
        soldToClient: soldToClient.trim() || null,
        gainReal: price - totalCost,
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function markProductShipped({ documentId, current }) {
  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        deliveredStatus: 'Enviado',
        shippedAt: new Date().toISOString(),
        takenByVendor: current?.takenByVendor?.trim() || 'En stock',
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function registerShippingInCash({ product }) {
  if (!product || isNonCalculatedCategory(product.category)) return null;

  const amount = Math.round(
    (Number(product.weight) || 0) *
      (Number(product.poundPrice) || 0) *
      (Number(product.usdPrice) || 0),
  );

  if (amount <= 0) return null;

  const { data } = await strapiClient.get('/api/cashes', {
    params: {
      sort: 'movementDate:desc',
      'pagination[pageSize]': 1,
    },
  });

  const previousBalance = Number(data.data?.[0]?.resto) || 0;

  const { data: created } = await strapiClient.post('/api/cashes', {
    data: {
      gasto: amount,
      ganancia: 0,
      resto: previousBalance - amount,
      motivoGasto: `Envío-${product.category || 'Producto'}-${product.productDescription || ''}`,
      motivoGanancia: '',
      expenseNature: 'envio',
      movementDate: new Date().toISOString(),
    },
  });

  return created.data;
}

export async function registerSaleInCash({ product, soldPrice }) {
  const price = Math.round(Number(soldPrice) || 0);
  if (!product || price <= 0) return null;
  if (isNonCalculatedCategory(product.category)) return null;

  const { data } = await strapiClient.get('/api/cashes', {
    params: {
      sort: 'movementDate:desc',
      'pagination[pageSize]': 1,
    },
  });

  const previousBalance = Number(data.data?.[0]?.resto) || 0;

  const { data: created } = await strapiClient.post('/api/cashes', {
    data: {
      gasto: 0,
      ganancia: price,
      resto: previousBalance + price,
      motivoGasto: '',
      motivoGanancia: `Venta-${product.category || 'Producto'}-${product.productDescription || ''}`,
      movementDate: new Date().toISOString(),
    },
  });

  return created.data;
}

export async function returnProductToStore({ documentId, current }) {
  const { data } = await strapiClient.put(
    `/api/products/${documentId}`,
    {
      data: {
        deliveredStatus: 'Recibido',
        takenByVendor: 'En stock',
        dateTakenByVendor: null,
        soldPrice: 0,
        soldDate: current?.soldDate || new Date().toISOString(),
        gainReal: 0,
      },
    },
    { params: { status: 'published' } },
  );

  return data.data;
}

export async function deleteProduct(documentId) {
  const { data } = await strapiClient.delete(`/api/products/${documentId}`);
  return data?.data ?? null;
}
