import { isNonCalculatedCategory } from './constants';

const STATUS_KEYS = ['comprado', 'enviado', 'recibido', 'vendido', 'otros'];

const STATUS_LABELS = {
  comprado: { singular: 'comprado', plural: 'comprados' },
  enviado: { singular: 'enviado', plural: 'enviados' },
  recibido: { singular: 'recibido', plural: 'recibidos' },
  vendido: { singular: 'vendido', plural: 'vendidos' },
  otros: { singular: 'otro', plural: 'otros' },
};

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function statusKey(value) {
  const status = String(value ?? '').trim().toLowerCase();
  if (status === 'comprado') return 'comprado';
  if (status === 'enviado') return 'enviado';
  if (status === 'recibido' || status === 'disponible') return 'recibido';
  if (status === 'vendido') return 'vendido';
  return 'otros';
}

function emptyStatusCounts() {
  return Object.fromEntries(STATUS_KEYS.map((key) => [key, 0]));
}

export function formatPurchaseStatusBreakdown(statuses = {}) {
  return STATUS_KEYS.filter((key) => Number(statuses?.[key]) > 0)
    .map((key) => {
      const count = Number(statuses[key]);
      const labels = STATUS_LABELS[key];
      return `${count} ${count === 1 ? labels.singular : labels.plural}`;
    })
    .join(' · ');
}

/**
 * Resume la inversión en compras de un mes calendario local a partir de la
 * fecha de compra (`buyDate`) y el costo total (`totalCost`) de cada producto.
 * Incluye los productos comprados en el mes sin importar su estado actual
 * (comprado, enviado, recibido o vendido). Excluye las categorías que no se
 * contabilizan (Conjunto).
 */
export function summarizePurchasesByMonth(products = [], year, month) {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);

  let total = 0;
  let count = 0;
  const statuses = emptyStatusCounts();

  for (const product of products) {
    if (isNonCalculatedCategory(product?.category)) continue;

    const date = toDate(product?.buyDate);
    if (!date || date < start || date >= end) continue;

    total += Number(product?.totalCost) || 0;
    count += 1;
    statuses[statusKey(product?.deliveredStatus)] += 1;
  }

  return { total: Math.round(total), count, statuses };
}
