import {
  EXPENSE_REPORT_CATEGORIES,
  OTHER_OPERATING_EXPENSE_CATEGORY,
  PURCHASE_EXPENSE_CATEGORY,
} from './constants';
import {
  expenseCategoryOf,
  isOperatingExpense,
  nonOperatingCategoryOf,
} from './classification';
import { summarizePurchasesByMonth } from '@/shared/lib/purchases';

const NON_OPERATING_CATEGORIES = [
  'Compra USD',
  'Envíos',
  'Pago de ganancia',
  'Ajustes',
];

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildExpenseReport(
  movements = [],
  { year, month, purchaseProducts = [] },
) {
  const operatingBuckets = new Map(
    EXPENSE_REPORT_CATEGORIES.map((category) => [
      category,
      { category, amount: 0, count: 0, affectsNetProfit: true },
    ]),
  );
  const nonOperatingBuckets = new Map(
    NON_OPERATING_CATEGORIES.map((category) => [
      category,
      { category, amount: 0, count: 0, affectsNetProfit: false },
    ]),
  );
  const previousMonth = new Date(year, month - 1, 1);

  let manualTotal = 0;
  let count = 0;
  let operatingTotal = 0;
  let nonOperatingManualTotal = 0;
  let previousManualTotal = 0;

  for (const movement of movements) {
    const amount = Number(movement?.gasto) || 0;
    if (amount <= 0) continue;

    const date = toDate(movement.movementDate || movement.createdAt);
    if (!date) continue;

    if (date.getFullYear() === year && date.getMonth() === month) {
      manualTotal += amount;
      count += 1;

      if (isOperatingExpense(movement)) {
        operatingTotal += amount;
        const category =
          expenseCategoryOf(movement) || OTHER_OPERATING_EXPENSE_CATEGORY;
        const bucket =
          operatingBuckets.get(category) ||
          operatingBuckets.get(OTHER_OPERATING_EXPENSE_CATEGORY);
        bucket.amount += amount;
        bucket.count += 1;
      } else {
        nonOperatingManualTotal += amount;
        const category = nonOperatingCategoryOf(movement);
        const bucket =
          nonOperatingBuckets.get(category) ||
          nonOperatingBuckets.get('Ajustes');
        bucket.amount += amount;
        bucket.count += 1;
      }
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
  const nonOperatingTotal = nonOperatingManualTotal + purchases.total;
  const previousTotal = previousManualTotal + previousPurchases.total;
  const shareOf = (amount) => (total > 0 ? (amount / total) * 100 : 0);

  const operatingRows = EXPENSE_REPORT_CATEGORIES.map((category) => {
    const bucket = operatingBuckets.get(category);
    return {
      ...bucket,
      share: shareOf(bucket.amount),
      automatic: false,
    };
  });

  const nonOperatingRows = NON_OPERATING_CATEGORIES.map((category) => {
    const bucket = nonOperatingBuckets.get(category);
    return {
      ...bucket,
      share: shareOf(bucket.amount),
      automatic: false,
    };
  }).filter((row) => row.amount > 0 || row.count > 0);

  const purchaseRow = {
    category: PURCHASE_EXPENSE_CATEGORY,
    amount: purchases.total,
    count: purchases.count,
    share: shareOf(purchases.total),
    automatic: true,
    affectsNetProfit: false,
    statuses: purchases.statuses,
  };

  const rows = [
    ...operatingRows.filter(
      (row) => row.category !== OTHER_OPERATING_EXPENSE_CATEGORY,
    ),
    ...nonOperatingRows,
    ...operatingRows.filter(
      (row) => row.category === OTHER_OPERATING_EXPENSE_CATEGORY,
    ),
    purchaseRow,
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
    operatingTotal,
    nonOperatingTotal,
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
