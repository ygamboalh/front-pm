export {
  SENT_BY_LABELS,
  SENT_BY_OPTIONS,
  SHOP_OPTIONS,
} from '@/shared/lib/constants';

export const DELIVERED_STATUS_OPTIONS = [
  'Pendiente',
  'Comprado',
  'Enviado por la tienda',
  'Recibido en Miami',
  'Enviado a Cuba',
  'Recibido',
  'Entregado',
];

export function toSelectOptions(values) {
  return values.map((value) => ({ value, label: value }));
}

export function getDeliveredStatusOptions(status) {
  const index = DELIVERED_STATUS_OPTIONS.indexOf(status);
  const allowed =
    index >= 0
      ? DELIVERED_STATUS_OPTIONS.slice(index)
      : status
        ? [status]
        : ['Pendiente'];

  return toSelectOptions(allowed);
}

export const PAY_STATUS_OPTIONS = ['Pagado', 'No pagado'];

export const ENCARGAR_CATEGORY_OPTIONS = [
  'Ropa',
  'Tecnología',
  'Belleza',
  'Herramientas',
  'Hogar',
  'Calzado',
  'Teléfonos móviles',
  'Juguetes',
  'Salud',
  'Electrodomésticos',
  'Moda infantil',
  'Joyería',
];
