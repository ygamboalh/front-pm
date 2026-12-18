import { strapiClient } from '@/shared/api/strapiClient';
import { normalizeConfiguration } from '@/features/configuracion/api';
import { isNonCalculatedCategory } from '@/shared/lib/constants';

const PRODUCT_FIELDS = {
  'fields[0]': 'totalCost',
  'fields[1]': 'weight',
  'fields[2]': 'poundPrice',
  'fields[3]': 'usdPrice',
  'fields[4]': 'takenByVendor',
  'fields[5]': 'deliveredStatus',
};

const ENCARGO_FIELDS = {
  'fields[0]': 'productWeight',
  'fields[1]': 'poundPrice',
  'fields[2]': 'deliveredStatus',
  'fields[3]': 'encargoCreatedAt',
  'fields[4]': 'productDescription',
  'fields[5]': 'shopName',
  'fields[6]': 'productPrice',
};

async function fetchAllPages(path, params = {}) {
  const pageSize = 100;
  let page = 1;
  let pageCount = 1;
  const items = [];

  do {
    const { data } = await strapiClient.get(path, {
      params: {
        ...params,
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
      },
    });

    items.push(...(data.data ?? []));
    pageCount = data.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return items;
}

function productShippingCost(product) {
  return (
    (Number(product.weight) || 0) *
    (Number(product.poundPrice) || 0) *
    (Number(product.usdPrice) || 0)
  );
}

function encargoShippingCost(encargo) {
  return (
    (Number(encargo.productWeight) || 0) *
    (Number(encargo.poundPrice) || 0) *
    (Number(encargo.shopping?.usdPrice) || 0)
  );
}

export async function fetchDashboardOverview() {
  const [
    configurations,
    openShoppings,
    encargos,
    stockProducts,
    purchasedProducts,
  ] = await Promise.all([
    strapiClient.get('/api/configurations', {
      params: {
        'pagination[pageSize]': 1,
        sort: 'configCreatedAt:desc',
      },
    }),
    strapiClient.get('/api/shoppings', {
      params: {
        'filters[isClosed][$eq]': false,
        'pagination[pageSize]': 1,
        sort: 'shoppingCreatedAt:desc',
      },
    }),
    fetchAllPages('/api/encargos', {
      ...ENCARGO_FIELDS,
      populate: 'shopping',
      sort: 'encargoCreatedAt:desc',
    }),
    fetchAllPages('/api/products', {
      ...PRODUCT_FIELDS,
      'filters[deliveredStatus][$eq]': 'Recibido',
      'filters[takenByVendor][$in][0]': 'En stock',
      'filters[takenByVendor][$in][1]': 'No asignado',
      'filters[takenByVendor][$in][2]': '',
    }),
    fetchAllPages('/api/products', {
      ...PRODUCT_FIELDS,
      'filters[deliveredStatus][$in][0]': 'Comprado',
      'filters[deliveredStatus][$in][1]': 'Enviado',
    }),
  ]);

  const pendingEncargos = encargos.filter(
    (encargo) => encargo.deliveredStatus !== 'Entregado',
  );
  const deliveredEncargos = encargos.filter(
    (encargo) => encargo.deliveredStatus === 'Entregado',
  );

  const storeCost = stockProducts.reduce(
    (total, product) => total + (Number(product.totalCost) || 0),
    0,
  );
  const purchasedCost = purchasedProducts.reduce(
    (total, product) => total + (Number(product.totalCost) || 0),
    0,
  );
  const purchasedShipping = purchasedProducts
    .filter((product) => product.deliveredStatus === 'Comprado')
    .reduce((total, product) => total + productShippingCost(product), 0);
  const shippedCount = purchasedProducts.filter(
    (product) => product.deliveredStatus === 'Enviado',
  ).length;
  const encargosShipping = encargos.reduce(
    (total, encargo) => total + encargoShippingCost(encargo),
    0,
  );

  return {
    configuration: normalizeConfiguration(configurations.data.data?.[0] ?? null),
    openShopping: openShoppings.data.data?.[0] ?? null,
    pendingEncargos: pendingEncargos.slice(0, 5),
    counts: {
      total: encargos.length,
      pending: pendingEncargos.length,
      delivered: deliveredEncargos.length,
      stock: stockProducts.length,
      purchased: purchasedProducts.length,
      shipped: shippedCount,
    },
    metrics: {
      storeCost: Math.round(storeCost),
      purchasedCost: Math.round(purchasedCost),
      purchasedShipping: Math.round(purchasedShipping),
      encargosShipping: Math.round(encargosShipping),
    },
  };
}

/**
 * Historial de productos vendidos de los últimos 13 meses, usado para
 * comparativas mensuales y para el gráfico del panel.
 */
export async function fetchSoldHistory() {
  const from = new Date();
  from.setMonth(from.getMonth() - 12, 1);
  from.setHours(0, 0, 0, 0);

  const pageSize = 100;
  let page = 1;
  let pageCount = 1;
  const items = [];

  do {
    const { data } = await strapiClient.get('/api/products', {
      params: {
        'filters[deliveredStatus][$eq]': 'Vendido',
        'filters[soldDate][$gte]': from.toISOString(),
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
        sort: 'soldDate:asc',
        populate: 'productImage',
      },
    });

    items.push(...(data.data ?? []));
    pageCount = data.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return items.filter(
    (product) => !isNonCalculatedCategory(product?.category),
  );
}
