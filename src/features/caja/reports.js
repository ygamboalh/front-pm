import { EXPENSE_REPORT_CATEGORIES } from './constants';

const FALLBACK_CATEGORY = 'Otros gastos';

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

export function buildExpenseReport(movements = [], { year, month }) {
  const buckets = new Map(
    EXPENSE_REPORT_CATEGORIES.map((category) => [
      category,
      { category, amount: 0, count: 0 },
    ]),
  );
  const previousMonth = new Date(year, month - 1, 1);

  let total = 0;
  let count = 0;
  let previousTotal = 0;

  for (const movement of movements) {
    const amount = Number(movement?.gasto) || 0;
    if (amount <= 0) continue;

    const date = toDate(movement.movementDate || movement.createdAt);
    if (!date) continue;

    if (date.getFullYear() === year && date.getMonth() === month) {
      const bucket = buckets.get(expenseCategoryOf(movement));
      bucket.amount += amount;
      bucket.count += 1;
      total += amount;
      count += 1;
    } else if (
      date.getFullYear() === previousMonth.getFullYear() &&
      date.getMonth() === previousMonth.getMonth()
    ) {
      previousTotal += amount;
    }
  }

  const rows = EXPENSE_REPORT_CATEGORIES.map((category) => {
    const bucket = buckets.get(category);
    return {
      ...bucket,
      share: total > 0 ? (bucket.amount / total) * 100 : 0,
    };
  });

  const top = rows.reduce(
    (best, row) => (row.amount > best.amount ? row : best),
    rows[0],
  );

  return {
    year,
    month,
    total,
    count,
    rows,
    topCategory: top && top.amount > 0 ? top : null,
    previousTotal,
    variation:
      previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null,
  };
}
