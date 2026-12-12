export const PRODUCT_CATEGORY_OPTIONS = [
  'Zapatos de hombre',
  'Zapatos de mujer',
  'Zapatos de niño',
  'Ventilador recargable',
  'Reloj inteligente',
  'Máquinas de pelar',
  'Baterías',
  'Bocinas',
  'Audífonos',
  'Amplificadores',
  'Belleza',
  'Conjunto',
  'Otros',
];

export const GAIN_PERCENT_OPTIONS = [25, 30, 35, 45];

export const DISCOUNT_OPTIONS = [0, 5, 8, 10, 15, 20];

export const PRODUCT_STATUS_OPTIONS = [
  'Comprado',
  'Enviado',
  'Recibido',
  'Disponible',
  'Vendido',
  'No disponible',
];

export const PRODUCT_CONDITION_OPTIONS = [
  'Nuevo',
  'Nuevo en nylon',
  'Nuevo en Caja',
  'Sellado en Caja',
  'Con detalles menores',
  'Con defectos',
  'Usado como nuevo',
  'Usado visible',
];

export function toSelectOptions(values) {
  return values.map((value) => ({ value, label: value }));
}
