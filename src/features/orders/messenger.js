import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { buildOrderItemRows } from './itemRows';

const DELIVERY_ZONE_LABELS = {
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
