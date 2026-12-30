import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { buildOrderItemRows } from './itemRows';

export const DELIVERY_ZONE_LABELS = {
  local: 'Local',
  localFar: 'Local alejado',
  far: 'Fuera del municipio',
};

function phoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function buildMessengerMessage(order) {
  if (!order) return '';

  const rows = buildOrderItemRows(order).filter((row) => !row.agotado);
  const productLines =
    rows.length > 0
      ? rows.map(
          (row) =>
            `• ${row.name} x${formatNumber(row.quantity)} — ${formatCup(row.lineTotal)}`,
        )
      : [
          `• ${order.productName || 'Producto'} — ${formatCup(
            order.productPrice,
          )}`,
        ];
  const productTotal = Number(order.productPrice) || 0;
  const deliveryTax = Number(order.deliveryTax) || 0;
  const totalToCollect = Number(order.total ?? order.productPrice) || 0;
  const lines = [
    'Hola, soy de Primera Mano. Datos para la entrega:',
    '',
    `Pedido: ${order.code || '—'}`,
    `Cliente: ${order.clientName || 'Cliente'}`,
    `Teléfono: ${order.clientPhoneNumber || 'Sin teléfono'}`,
    `Dirección: ${order.deliveryAddress || 'Por confirmar'}`,
  ];

  if (order.deliveryZone) {
    lines.push(
      `Zona: ${DELIVERY_ZONE_LABELS[order.deliveryZone] || order.deliveryZone}`,
    );
  }

  lines.push(
    '',
    'Productos:',
    ...productLines,
    '',
    `Importe de productos: ${formatCup(productTotal)}`,
  );

  if (deliveryTax > 0) {
    lines.push(`Mensajería: ${formatCup(deliveryTax)}`);
  }

  lines.push(`Precio a cobrar: ${formatCup(totalToCollect)}`);

  if (order.note) {
    lines.push('', `Nota: ${order.note}`);
  }

  return lines.join('\n');
}

export function buildMessengerWhatsAppLink(order, messengerPhone) {
  const digits = phoneDigits(messengerPhone);
  const text = encodeURIComponent(buildMessengerMessage(order));

  return digits
    ? `https://wa.me/${digits}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function deliveryZoneLabel(zone) {
  return DELIVERY_ZONE_LABELS[zone] || zone || 'Sin zona';
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(left, right) {
  return (
    left &&
    right &&
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function summarizeMessengerOrders(orders = []) {
  const now = new Date();
  const list = (Array.isArray(orders) ? orders : []).filter(
    (order) =>
      !['Cancelada', 'Cancelada por el usuario'].includes(order.status),
  );
  const delivered = list.filter((order) => order.status === 'Entregada');
  const active = list.filter((order) =>
    ['Confirmada', 'En camino'].includes(order.status),
  );
  const feeOf = (order) => Math.max(0, Number(order?.messengerFee) || 0);
  const sum = (items) => items.reduce((total, order) => total + feeOf(order), 0);

  const deliveredToday = delivered.filter((order) =>
    isSameDay(toDate(order.deliveredAt), now),
  );
  const deliveredThisMonth = delivered.filter((order) => {
    const date = toDate(order.deliveredAt);
    return (
      date &&
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  });

  return {
    activeCount: active.length,
    deliveredCount: delivered.length,
    totalEarned: sum(delivered),
    pendingPayment: sum(
      delivered.filter((order) => !order.messengerPaid),
    ),
    paid: sum(delivered.filter((order) => order.messengerPaid)),
    todayEarned: sum(deliveredToday),
    monthEarned: sum(deliveredThisMonth),
    activeEstimated: sum(active),
  };
}

export function sortOrdersForMessenger(orders = []) {
  const priority = { 'En camino': 0, Confirmada: 1, Entregada: 2 };
  return [...(Array.isArray(orders) ? orders : [])].sort((left, right) => {
    const leftPriority = priority[left.status] ?? 9;
    const rightPriority = priority[right.status] ?? 9;
    if (leftPriority !== rightPriority) return leftPriority - rightPriority;
    const leftDate =
      toDate(left.assignedAt || left.createdAt)?.getTime() || 0;
    const rightDate =
      toDate(right.assignedAt || right.createdAt)?.getTime() || 0;
    return rightDate - leftDate;
  });
}
