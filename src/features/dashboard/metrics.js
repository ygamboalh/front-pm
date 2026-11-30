const dayFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
});

function startOfDay(value = new Date()) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function soldDateOf(product) {
  if (!product?.soldDate) return null;
  const date = new Date(product.soldDate);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildDailySeries(products, days) {
  const end = startOfDay();
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));

  const buckets = new Map();
  for (let index = 0; index < days; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    buckets.set(key, {
      date,
      label: dayFormatter.format(date),
      amount: 0,
      gain: 0,
      count: 0,
    });
  }

  for (const product of products) {
    const date = soldDateOf(product);
    if (!date || date < start || date > end) continue;

    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;

    bucket.amount += Number(product.soldPrice) || 0;
    bucket.gain += Number(product.gainReal) || 0;
    bucket.count += 1;
  }

  return [...buckets.values()];
}

export function monthStats(products, offset = 0) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);

  const stats = { count: 0, amount: 0, gain: 0 };

  for (const product of products) {
    const date = soldDateOf(product);
    if (!date || date < start || date >= end) continue;

    stats.count += 1;
    stats.amount += Number(product.soldPrice) || 0;
    stats.gain += Number(product.gainReal) || 0;
  }

  return stats;
}

export function percentChange(current, previous) {
  const base = Number(previous) || 0;
  if (base === 0) return null;
  return ((Number(current) || 0) - base) / base * 100;
}

export function topCategories(products, offset = 0, limit = 5) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);

  const map = new Map();
  let totalGain = 0;

  for (const product of products) {
    const date = soldDateOf(product);
    if (!date || date < start || date >= end) continue;

    const category = product.category?.trim() || 'Otros';
    const row = map.get(category) ?? { category, gain: 0, amount: 0, count: 0 };
    row.gain += Number(product.gainReal) || 0;
    row.amount += Number(product.soldPrice) || 0;
    row.count += 1;
    totalGain += Number(product.gainReal) || 0;
    map.set(category, row);
  }

  return [...map.values()]
    .sort((a, b) => b.gain - a.gain)
    .slice(0, limit)
    .map((row) => ({
      ...row,
      percent: totalGain > 0 ? (row.gain / totalGain) * 100 : 0,
    }));
}

export function recentSales(products, limit = 5) {
  return [...products]
    .filter((product) => soldDateOf(product))
    .sort((a, b) => soldDateOf(b) - soldDateOf(a))
    .slice(0, limit);
}
