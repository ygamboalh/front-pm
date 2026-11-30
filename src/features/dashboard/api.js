import { strapiClient } from '@/shared/api/strapiClient';
import { normalizeConfiguration } from '@/features/configuracion/api';

const PENDING_FILTER = { 'filters[deliveredStatus][$ne]': 'Entregado' };
const DELIVERED_FILTER = { 'filters[deliveredStatus][$eq]': 'Entregado' };

export async function fetchDashboardOverview() {
  const [
    configurations,
    openShoppings,
    pendingEncargos,
    totalEncargos,
    deliveredEncargos,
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
    strapiClient.get('/api/encargos', {
      params: {
        ...PENDING_FILTER,
        'pagination[pageSize]': 5,
        sort: 'encargoCreatedAt:desc',
      },
    }),
    strapiClient.get('/api/encargos', {
      params: { 'pagination[pageSize]': 1 },
    }),
    strapiClient.get('/api/encargos', {
      params: { ...DELIVERED_FILTER, 'pagination[pageSize]': 1 },
    }),
    strapiClient.get('/api/products', {
      params: {
        'filters[deliveredStatus][$eq]': 'Recibido',
        'filters[takenByVendor][$in][0]': 'En stock',
        'filters[takenByVendor][$in][1]': 'No asignado',
        'filters[takenByVendor][$in][2]': '',
        'pagination[pageSize]': 1,
      },
    }),
    strapiClient.get('/api/products', {
      params: {
        'filters[deliveredStatus][$eq]': 'Comprado',
        'pagination[pageSize]': 1,
      },
    }),
  ]);

  return {
    configuration: normalizeConfiguration(configurations.data.data?.[0] ?? null),
    openShopping: openShoppings.data.data?.[0] ?? null,
    pendingEncargos: pendingEncargos.data.data ?? [],
    counts: {
      total: totalEncargos.data.meta?.pagination?.total ?? 0,
      pending: pendingEncargos.data.meta?.pagination?.total ?? 0,
      delivered: deliveredEncargos.data.meta?.pagination?.total ?? 0,
      stock: stockProducts.data.meta?.pagination?.total ?? 0,
      purchased: purchasedProducts.data.meta?.pagination?.total ?? 0,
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

  return items;
}
