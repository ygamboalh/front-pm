export const INCOME_REASONS = ['Venta', 'Encargo', 'Fondo', 'Otros ingresos'];

export const EXPENSE_REASONS = [
  'Compra USD',
  'Pago de ganancia',
  'Aduana',
  'Impuestos',
  'Familia',
  'Devolución',
  'Casa',
  'Ajustes',
  'Otros gastos',
];

// Categorías que resume el informe mensual de gastos en Caja.
// Cualquier otro motivo se agrupa en "Otros gastos".
export const EXPENSE_REPORT_CATEGORIES = [
  'Aduana',
  'Casa',
  'Familia',
  'Impuestos',
  'Otros gastos',
];

export const CASH_TYPE_OPTIONS = [
  { value: '', label: 'Todos los movimientos' },
  { value: 'ganancia', label: 'Ganancias' },
  { value: 'gasto', label: 'Gastos' },
];
