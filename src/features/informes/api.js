import { strapiClient } from '@/shared/api/strapiClient';
import { fetchCashMovements } from '@/features/caja/api';
import { fetchClients } from '@/features/clientes/api';
import { normalizeConfiguration } from '@/features/configuracion/api';
import { fetchOrders } from '@/features/orders/api';
import { isNonCalculatedCategory } from '@/shared/lib/constants';
import { marginPercent } from '@/shared/lib/margins';
import { buildMonthlyMetrics } from './monthly';

const ACTIVE_STATUSES = ['Recibido', 'Disponible'];

function buildFields(fields) {
  return Object.fromEntries(fields.map((field, index) => [`fields[${index}]`, field]));
}

async function fetchAllCollection(path, fields, extraParams = {}) {
  const pageSize = 100;
  let page = 1;
  let pageCount = 1;
  const items = [];

  do {
    const { data } = await strapiClient.get(path, {
      params: {
        ...buildFields(fields),
        ...extraParams,
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
        sort: 'id:asc',
      },
    });

    items.push(...(data.data ?? []));
    pageCount = data.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return items;
}

function sumField(items, field) {
  return items.reduce((total, item) => total + (Number(item?.[field]) || 0), 0);
}

function categoryOf(product) {
  return product.category?.trim() || 'Sin categoría';
}

function isInStock(product) {
  const vendor = (product.takenByVendor || '').trim();
  return !vendor || vendor === 'En stock' || vendor === 'No asignado';
}

function soldCategoryRows(products, categories) {
  const map = new Map();

  for (const category of categories) {
    map.set(category, { category, count: 0, cost: 0, amount: 0, gain: 0 });
  }

  for (const product of products) {
    const key = categoryOf(product);
    const row =
      map.get(key) ?? { category: key, count: 0, cost: 0, amount: 0, gain: 0 };

    row.count += 1;
    row.cost += Number(product.totalCost) || 0;
    row.amount += Number(product.soldPrice) || 0;
    row.gain += Number(product.gainReal) || 0;
    map.set(key, row);
  }

  return [...map.values()]
    .map((row) => ({
      ...row,
      percent: marginPercent(row.gain, row.amount),
    }))
    .sort((a, b) => b.amount - a.amount);
}

function isLocalPurchase(product) {
  const shop = String(product?.shopName || '').trim().toLowerCase();
  const origin = String(product?.purchaseOrigin || '').trim().toLowerCase();
  return shop === 'local' || shop === 'compra local' || origin === 'local';
}

function summarizePurchaseProducts(products) {
  const active = products.filter((product) =>
    ACTIVE_STATUSES.includes(product.deliveredStatus),
  );
  const stock = active.filter((product) => isInStock(product));
  const vendor = active.filter((product) => !isInStock(product));
  const inTransit = products.filter((product) =>
    ['Comprado', 'Enviado'].includes(product.deliveredStatus),
  );
  const inventory = [...stock, ...inTransit];
  const inventoryCost = sumField(inventory, 'totalCost');
  const inventorySaleValue = sumField(inventory, 'sellPrice');
  const virtualGain = inventorySaleValue - inventoryCost;

  return {
    count: products.length,
    totalCost: sumField(products, 'totalCost'),
    stockCount: stock.length,
    stockCost: sumField(stock, 'totalCost'),
    vendorCount: vendor.length,
    vendorCost: sumField(vendor, 'totalCost'),
    purchasedCount: inTransit.length,
    purchasedCost: sumField(inTransit, 'totalCost'),
    inventoryCount: inventory.length,
    inventoryCost,
    inventorySaleValue,
    virtualGain,
    virtualMargin: marginPercent(virtualGain, inventorySaleValue),
  };
}

function summarizeSoldPurchaseProducts(products) {
  const sold = products.filter(
    (product) => product.deliveredStatus === 'Vendido',
  );
  const soldCost = sumField(sold, 'totalCost');
  const soldRevenue = sumField(sold, 'soldPrice');
  const realGain = sumField(sold, 'gainReal');

  return {
    soldCount: sold.length,
    soldCost,
    soldRevenue,
    realGain,
    realMargin: marginPercent(realGain, soldRevenue),
  };
}

function summarizeOriginProducts(products) {
  const notSold = products.filter(
    (product) => product.deliveredStatus !== 'Vendido',
  );

  return {
    ...summarizePurchaseProducts(notSold),
    ...summarizeSoldPurchaseProducts(products),
  };
}

function buildPurchaseOriginReport(products) {
  const localProducts = products.filter(isLocalPurchase);
  const internetProducts = products.filter(
    (product) => !isLocalPurchase(product),
  );

  return {
    rows: [
      {
        key: 'internet',
        label: 'Internet',
        ...summarizeOriginProducts(internetProducts),
      },
      {
        key: 'local',
        label: 'Local',
        ...summarizeOriginProducts(localProducts),
      },
    ],
    totals: summarizeOriginProducts(products),
  };
}

function inventoryCategoryRows(products, totalInvestment, categories) {
  const map = new Map();

  for (const category of categories) {
    map.set(category, {
      category,
      count: 0,
      investment: 0,
      sale: 0,
      gain: 0,
    });
  }

  for (const product of products) {
    const key = categoryOf(product);
    const row = map.get(key) ?? {
      category: key,
      count: 0,
      investment: 0,
      sale: 0,
      gain: 0,
    };

    row.count += 1;
    row.investment += Number(product.totalCost) || 0;
    row.sale += Number(product.sellPrice) || 0;
    row.gain += Number(product.gainPlanned) || 0;
    map.set(key, row);
  }

  return [...map.values()]
    .map((row) => ({
      ...row,
      percent: marginPercent(row.gain, row.sale),
      share: totalInvestment > 0 ? (row.investment / totalInvestment) * 100 : 0,
    }))
    .sort((a, b) => b.investment - a.investment);
}

export function buildReportData({
  configuration,
  products,
  shoppings,
  encargos,
  types = [],
}) {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${now.getMonth()}`;

  const reportableProducts = products.filter(
    (product) => !isNonCalculatedCategory(product.category),
  );

  const typeCategories = [...types]
    .sort((a, b) => (Number(a.typeId) || 0) - (Number(b.typeId) || 0))
    .map((type) => type.description?.trim())
    .filter(Boolean)
    .filter((category) => !isNonCalculatedCategory(category));
  const productCategories = [...new Set(reportableProducts.map(categoryOf))];
  const reportCategories = [
    ...typeCategories,
    ...productCategories.filter((category) => !typeCategories.includes(category)),
  ];

  const soldProducts = reportableProducts.filter(
    (product) => product.deliveredStatus === 'Vendido',
  );
  const soldThisMonth = soldProducts.filter((product) => {
    if (!product.soldDate) return false;
    const date = new Date(product.soldDate);
    return `${date.getFullYear()}-${date.getMonth()}` === monthKey;
  });

  const purchasedProducts = reportableProducts.filter((product) =>
    ['Comprado', 'Enviado'].includes(product.deliveredStatus),
  );
  const activeProducts = reportableProducts.filter((product) =>
    ACTIVE_STATUSES.includes(product.deliveredStatus),
  );
  const stockProducts = activeProducts.filter(isInStock);
  const vendorProducts = activeProducts.filter((product) => !isInStock(product));

  const closedShoppings = shoppings.filter((shopping) => shopping.isClosed);
  const pendingEncargos = encargos.filter(
    (encargo) => encargo.deliveredStatus !== 'Entregado',
  );
  const deliveredEncargos = encargos.filter(
    (encargo) => encargo.deliveredStatus === 'Entregado',
  );

  const stockInvestment = sumField(stockProducts, 'totalCost');
  const purchaseInvestment = sumField(purchasedProducts, 'totalCost');
  const soldCost = sumField(soldProducts, 'totalCost');
  const soldAmount = sumField(soldProducts, 'soldPrice');
  const realGain = sumField(soldProducts, 'gainReal');
  const virtualGain =
    sumField([...purchasedProducts, ...stockProducts], 'sellPrice') -
    (purchaseInvestment + stockInvestment);

  const soldRows = soldCategoryRows(soldThisMonth, reportCategories);
  const soldTotals = soldRows.reduce(
    (totals, row) => ({
      count: totals.count + row.count,
      cost: totals.cost + row.cost,
      amount: totals.amount + row.amount,
      gain: totals.gain + row.gain,
    }),
    { count: 0, cost: 0, amount: 0, gain: 0 },
  );

  const inventoryRows = inventoryCategoryRows(
    purchasedProducts,
    purchaseInvestment,
    reportCategories,
  );
  const inventoryTotals = inventoryRows.reduce(
    (totals, row) => ({
      count: totals.count + row.count,
      investment: totals.investment + row.investment,
      sale: totals.sale + row.sale,
      gain: totals.gain + row.gain,
    }),
    { count: 0, investment: 0, sale: 0, gain: 0 },
  );

  const totalBuySpent = sumField(closedShoppings, 'buySpent');
  const totalShippingSpent = sumField(closedShoppings, 'shippingSpent');
  const totalWeight = sumField(closedShoppings, 'totalWeight');
  const totalSpent = sumField(closedShoppings, 'totalSpent');

  return {
    month: now.getMonth(),
    year: now.getFullYear(),
    general: {
      usdPrice: configuration?.usdPrice ?? 0,
      poundPrice: configuration?.poundPrice ?? 0,
      shoppingCount: shoppings.length,
      closedShoppingCount: closedShoppings.length,
      totalBuySpent,
      totalShippingSpent,
      totalWeight,
      totalSpent,
      totalEncargos: encargos.length,
      pendingEncargos: pendingEncargos.length,
      deliveredEncargos: deliveredEncargos.length,
      realGain,
    },
    business: {
      stockCount: stockProducts.length,
      stockInvestment,
      vendorCount: vendorProducts.length,
      purchasedCount: purchasedProducts.length,
      purchaseInvestment,
      soldCount: soldProducts.length,
      soldCost,
      soldAmount,
      realGain,
      virtualGain,
      purchasePounds: sumField(purchasedProducts, 'weight'),
      encargoPounds: sumField(pendingEncargos, 'productWeight'),
    },
    sold: {
      rows: soldRows,
      totals: {
        ...soldTotals,
        percent: marginPercent(soldTotals.gain, soldTotals.amount),
      },
    },
    inventory: {
      rows: inventoryRows,
      totals: {
        ...inventoryTotals,
        percent: marginPercent(inventoryTotals.gain, inventoryTotals.sale),
      },
    },
    purchaseOrigins: buildPurchaseOriginReport(reportableProducts),
  };
}

export async function fetchReportData() {
  const [configurations, products, shoppings, encargos, types] = await Promise.all([
    strapiClient.get('/api/configurations', {
      params: { 'pagination[pageSize]': 1, sort: 'configCreatedAt:desc' },
    }),
    fetchAllCollection('/api/products', [
      'category',
      'deliveredStatus',
      'totalCost',
      'gainPlanned',
      'gainReal',
      'sellPrice',
      'soldPrice',
      'soldDate',
      'weight',
      'takenByVendor',
      'purchaseOrigin',
      'shopName',
    ]),
    fetchAllCollection('/api/shoppings', [
      'isClosed',
      'buySpent',
      'shippingSpent',
      'totalWeight',
      'totalSpent',
      'totalEncargos',
      'shoppingCreatedAt',
    ]),
    fetchAllCollection('/api/encargos', ['productWeight', 'deliveredStatus']),
    fetchAllCollection('/api/typess', ['typeId', 'description']),
  ]);

  return buildReportData({
    configuration: normalizeConfiguration(configurations.data.data?.[0] ?? null),
    products,
    shoppings,
    encargos,
    types,
  });
}

export async function fetchMonthlyReports() {
  const { data } = await strapiClient.get('/api/monthly-reports');
  return Array.isArray(data?.data) ? data.data : [];
}

export async function fetchMonthlyReportPreview({ year, month }) {
  const [products, cashMovements, encargos, clients, orders] =
    await Promise.all([
      fetchAllCollection('/api/products', [
        'category',
        'deliveredStatus',
        'totalCost',
        'soldPrice',
        'soldDate',
        'buyDate',
        'weight',
        'poundPrice',
        'usdPrice',
        'takenByVendor',
      ]),
      fetchCashMovements(),
      fetchAllCollection(
        '/api/encargos',
        ['productWeight', 'poundPrice', 'deliveredStatus'],
        { populate: 'shopping' },
      ),
      fetchClients(),
      fetchOrders(),
    ]);

  return buildMonthlyMetrics({
    products,
    cashMovements,
    encargos,
    clients,
    orders,
    year,
    month,
  });
}

export async function saveMonthlyGoal({ year, month, salesGoal }) {
  const { data } = await strapiClient.post('/api/monthly-reports/goal', {
    data: { year, month, salesGoal },
  });

  return data?.data ?? null;
}

export async function closeMonthlyReport({
  year,
  month,
  salesGoal,
  notes = '',
  metrics,
}) {
  const { data } = await strapiClient.post('/api/monthly-reports/close', {
    data: {
      year,
      month,
      salesGoal,
      notes,
      ...metrics,
    },
  });

  return data?.data ?? null;
}
