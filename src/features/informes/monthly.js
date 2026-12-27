import { isNonCalculatedCategory } from '@/shared/lib/constants';
import {
  expenseCategoryOf,
  isOperatingExpense,
} from '@/features/caja/classification';

function round(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number);
}

function sumField(items, field) {
  return items.reduce((total, item) => total + (Number(item?.[field]) || 0), 0);
}

function isInMonth(value, year, month) {
  if (!value) return false;
  const date = new Date(value);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1
  );
}

function isInStock(product) {
  const vendor = String(product?.takenByVendor || '').trim();
  return !vendor || vendor === 'En stock' || vendor === 'No asignado';
}

export function monthKeyOf(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function currentPeriod(date = new Date()) {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  };
}

export function buildMonthlyMetrics({
  products = [],
  cashMovements = [],
  encargos = [],
  clients = [],
  orders = [],
  year,
  month,
}) {
  const reportable = products.filter(
    (product) => !isNonCalculatedCategory(product?.category),
  );

  const soldThisMonth = reportable.filter(
    (product) =>
      product.deliveredStatus === 'Vendido' &&
      isInMonth(product.soldDate, year, month),
  );
  const purchasedThisMonth = reportable.filter((product) =>
    isInMonth(product.buyDate, year, month),
  );

  const totalSales = round(sumField(soldThisMonth, 'soldPrice'));
  const salesCost = round(sumField(soldThisMonth, 'totalCost'));
  const realGain = totalSales - salesCost;
  const marginPercent =
    totalSales > 0 ? Math.round((realGain / totalSales) * 10000) / 100 : 0;
  const purchaseInvestment = round(sumField(purchasedThisMonth, 'totalCost'));

  let operatingExpensesRaw = 0;
  let houseExpenses = 0;
  let customsExpenses = 0;
  let taxExpenses = 0;
  let familyExpenses = 0;
  let refundExpenses = 0;
  let otherOperatingExpenses = 0;

  for (const movement of cashMovements) {
    if ((Number(movement?.gasto) || 0) <= 0) continue;
    if (!isOperatingExpense(movement)) continue;
    if (
      !isInMonth(
        movement?.movementDate || movement?.createdAt,
        year,
        month,
      )
    ) {
      continue;
    }

    const amount = round(Number(movement.gasto) || 0);
    operatingExpensesRaw += amount;

    const category = expenseCategoryOf(movement);
    if (category === 'Casa') houseExpenses += amount;
    else if (category === 'Aduana') customsExpenses += amount;
    else if (category === 'Impuestos') taxExpenses += amount;
    else if (category === 'Familia') familyExpenses += amount;
    else if (category === 'Devolución') refundExpenses += amount;
    else otherOperatingExpenses += amount;
  }

  const operatingExpenses = round(operatingExpensesRaw);
  const netGain = realGain - operatingExpenses;
  const netMarginPercent =
    totalSales > 0 ? Math.round((netGain / totalSales) * 10000) / 100 : 0;

  const activeProducts = reportable.filter((product) =>
    ['Recibido', 'Disponible'].includes(product.deliveredStatus),
  );
  const stockProducts = activeProducts.filter(isInStock);
  const purchasedProducts = reportable.filter((product) =>
    ['Comprado', 'Enviado'].includes(product.deliveredStatus),
  );

  const storeInventory = round(sumField(stockProducts, 'totalCost'));
  const purchasedInventory = round(sumField(purchasedProducts, 'totalCost'));

  const purchasedShipping = purchasedProducts
    .filter((product) => product.deliveredStatus === 'Comprado')
    .reduce(
      (total, product) =>
        total +
        (Number(product.weight) || 0) *
          (Number(product.poundPrice) || 0) *
          (Number(product.usdPrice) || 0),
      0,
    );

  const encargosShipping = encargos.reduce(
    (total, encargo) =>
      total +
      (Number(encargo.productWeight) || 0) *
        (Number(encargo.poundPrice) || 0) *
        (Number(encargo.shopping?.usdPrice) || 0),
    0,
  );

  const pendingShipping =
    round(purchasedShipping) + round(encargosShipping);
  const cashBalance = round(Number(cashMovements[0]?.resto) || 0);
  const totalFund =
    storeInventory + purchasedInventory + cashBalance - pendingShipping;
  const registeredClients = clients.filter((client) => {
    const role = String(client?.role || '').trim().toLowerCase();
    return (
      role === 'client' &&
      isInMonth(client?.registerDate || client?.createdAt, year, month)
    );
  }).length;
  const deliveredOrders = orders.filter(
    (order) =>
      String(order?.status || '').trim() === 'Entregada' &&
      isInMonth(order?.deliveredAt || order?.updatedAt, year, month),
  ).length;

  return {
    salesCount: soldThisMonth.length,
    totalSales,
    recoveredInvestment: totalSales,
    salesCost,
    realGain,
    marginPercent,
    operatingExpenses,
    houseExpenses: round(houseExpenses),
    customsExpenses: round(customsExpenses),
    taxExpenses: round(taxExpenses),
    familyExpenses: round(familyExpenses),
    refundExpenses: round(refundExpenses),
    otherOperatingExpenses: round(otherOperatingExpenses),
    netGain,
    netMarginPercent,
    purchaseCount: purchasedThisMonth.length,
    purchaseInvestment,
    cashBalance,
    storeInventory,
    purchasedInventory,
    pendingShipping,
    totalFund: round(totalFund),
    registeredClients,
    deliveredOrders,
  };
}
