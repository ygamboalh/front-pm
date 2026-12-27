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
  'Otros gastos operativos',
];

export const EXPENSE_NATURE_OPTIONS = [
  {
    value: 'operativo',
    label: 'Gasto operativo',
    hint: 'Resta en la ganancia neta del mes',
  },
  {
    value: 'inventario',
    label: 'Compra de USD / inventario',
    hint: 'Solo afecta la caja',
  },
  {
    value: 'envio',
    label: 'Envío',
    hint: 'Solo afecta la caja; ya está en el costo del producto',
  },
  {
    value: 'retiro',
    label: 'Retiro de ganancia',
    hint: 'Solo afecta la caja',
  },
  {
    value: 'ajuste',
    label: 'Ajuste',
    hint: 'Solo afecta la caja',
  },
];

// Categorías que resume el informe mensual de gastos operativos en Caja.
export const EXPENSE_REPORT_CATEGORIES = [
  'Aduana',
  'Casa',
  'Familia',
  'Impuestos',
  'Devolución',
  'Otros gastos operativos',
];

export const OTHER_OPERATING_EXPENSE_CATEGORY = 'Otros gastos operativos';
export const PURCHASE_EXPENSE_CATEGORY = 'Compra de productos';

export const CASH_TYPE_OPTIONS = [
  { value: '', label: 'Todos los movimientos' },
  { value: 'ganancia', label: 'Ganancias' },
  { value: 'gasto', label: 'Gastos' },
];
