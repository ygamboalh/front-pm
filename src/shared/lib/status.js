const PAY_STATUS_VARIANTS = {
  pagado: 'success',
  parcial: 'warning',
  'no pagado': 'danger',
  pendiente: 'neutral',
};

const DELIVERED_STATUS_VARIANTS = {
  entregado: 'success',
  entregada: 'success',
  confirmada: 'brand',
  'en camino': 'warning',
  cancelada: 'danger',
  'cancelada por el usuario': 'danger',
  expirada: 'neutral',
  vendido: 'success',
  comprado: 'brand',
  enviado: 'warning',
  'enviado por la tienda': 'brand',
  'recibido en miami': 'percent',
  'enviado a cuba': 'warning',
  recibido: 'brand',
  disponible: 'brand',
  pendiente: 'neutral',
  reservado: 'warning',
  eliminado: 'danger',
  'no disponible': 'danger',
};

function normalize(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function payStatusVariant(status) {
  return PAY_STATUS_VARIANTS[normalize(status)] || 'neutral';
}

export function deliveredStatusVariant(status) {
  return DELIVERED_STATUS_VARIANTS[normalize(status)] || 'neutral';
}

export function productStatusLabel(status) {
  if (normalize(status) === 'vendido') return 'Ya vendido';
  return status || 'Sin estado';
}
