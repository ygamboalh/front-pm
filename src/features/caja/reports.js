import { EXPENSE_REPORT_CATEGORIES } from './constants';
import { summarizePurchasesByMonth } from '@/shared/lib/purchases';

const FALLBACK_CATEGORY = 'Otros gastos';
const PURCHASE_CATEGORY = 'Compra de productos';

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function expenseCategoryOf(movement) {
  const motive = String(movement?.motivoGasto ?? '').trim().toLowerCase();
  const match = EXPENSE_REPORT_CATEGORIES.find(
    (category) => category.toLowerCase() === motive,
  );
  return match || FALLBACK_CATEGORY;
}

export function buildExpenseReport(
  movements = [],
  { year, month, purchaseProducts = [] },
) {
  const buckets = new Map(
    EXPENSE_REPORT_CATEGORIES.map((category) => [
      category,
      { category, amount: 0, count: 0 },
    ]),
  );
  const previousMonth = new Date(year, month - 1, 1);

  let manualTotal = 0;
  let count = 0;
  let previousManualTotal = 0;

  for (const movement of movements) {
    const amount = Number(movement?.gasto) || 0;
    if (amount <= 0) continue;

    const date = toDate(movement.movementDate || movement.createdAt);
    if (!date) continue;

    if (date.getFullYear() === year && date.getMonth() === month) {
      const bucket = buckets.get(expenseCategoryOf(movement));
      bucket.amount += amount;
      bucket.count += 1;
      manualTotal += amount;
      count += 1;
    } else if (
      date.getFullYear() === previousMonth.getFullYear() &&
      date.getMonth() === previousMonth.getMonth()
    ) {
      previousManualTotal += amount;
    }
  }

  const purchases = summarizePurchasesByMonth(purchaseProducts, year, month);
  const previousPurchases = summarizePurchasesByMonth(
    purchaseProducts,
    previousMonth.getFullYear(),
    previousMonth.getMonth(),
  );

  const total = manualTotal + purchases.total;
  const previousTotal = previousManualTotal + previousPurchases.total;
  const shareOf = (amount) => (total > 0 ? (amount / total) * 100 : 0);

  const baseRows = EXPENSE_REPORT_CATEGORIES.map((category) => {
    const bucket = buckets.get(category);
    return { ...bucket, share: shareOf(bucket.amount), automatic: false };
  });

  const purchaseRow = {
    category: PURCHASE_CATEGORY,
    amount: purchases.total,
    count: purchases.count,
    share: shareOf(purchases.total),
    automatic: true,
    statuses: purchases.statuses,
  };

  const rows = [
    ...baseRows.filter((row) => row.category !== FALLBACK_CATEGORY),
    purchaseRow,
    ...baseRows.filter((row) => row.category === FALLBACK_CATEGORY),
  ];

  const top = rows.reduce(
    (best, row) => (row.amount > best.amount ? row : best),
    rows[0],
  );

  return {
    year,
    month,
    total,
    manualTotal,
    purchaseTotal: purchases.total,
    count,
    purchaseCount: purchases.count,
    rows,
    topCategory: top && top.amount > 0 ? top : null,
    previousTotal,
    variation:
      previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null,
  };
}
