export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Primera Mano';
export const APP_VERSION = '0.1.0 · Fase 8';

export const SENT_BY_OPTIONS = ['Avion', 'Barco'];

export const SENT_BY_LABELS = {
  Avion: 'Avión',
  Barco: 'Barco',
};

export const PURCHASE_TYPE_LABELS = {
  internet: 'Por internet',
  local: 'Compra local',
};

export const PURCHASE_TYPE_OPTIONS = [
  { value: 'internet', label: PURCHASE_TYPE_LABELS.internet },
  { value: 'local', label: PURCHASE_TYPE_LABELS.local },
];

export const PURCHASE_ORIGIN_LABELS = {
  internet: 'Internet',
  local: 'Local',
};

export const SHOP_OPTIONS = [
  'Temu',
  'Shein',
  'AliExpress',
  'Amazon',
  'eBay',
  'Walmart',
  'Otra',
];

export const PAY_STATUS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  parcial: 'Parcial',
};

export const DELIVERED_STATUS = {
  pendiente: 'Pendiente',
  recibido: 'Recibido',
  entregado: 'Entregado',
  vendido: 'Vendido',
};

/**
 * Los productos de esta categoría se gestionan como cualquier otro producto,
 * pero quedan fuera de los cálculos agregados: informes, resumen de ventas,
 * porcentajes y movimientos de Caja.
 */
export const NON_CALCULATED_CATEGORY = 'Conjunto';

export function isNonCalculatedCategory(category) {
  return (
    String(category ?? '').trim().toLowerCase() ===
    NON_CALCULATED_CATEGORY.toLowerCase()
  );
}
