import {
  EXPENSE_NATURE_OPTIONS,
  OTHER_OPERATING_EXPENSE_CATEGORY,
} from './constants';

const NATURE_VALUES = new Set(EXPENSE_NATURE_OPTIONS.map((option) => option.value));

const OPERATING_CATEGORY_BY_REASON = {
  aduana: 'Aduana',
  casa: 'Casa',
  familia: 'Familia',
  impuestos: 'Impuestos',
  impuesto: 'Impuestos',
  devolucion: 'Devolución',
  devoluciones: 'Devolución',
};

function normalizeKey(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function inferExpenseNature(movementOrMotive) {
  const source =
    typeof movementOrMotive === 'string'
      ? { motivoGasto: movementOrMotive }
      : movementOrMotive || {};
  const motive = normalizeKey(source.motivoGasto);

  if (!motive) return 'operativo';

  if (motive.startsWith('envio') || motive === 'envios') return 'envio';
  if (
    motive.includes('compra usd') ||
    motive.includes('compra de usd') ||
    motive.includes('compra de producto') ||
    motive.includes('compra de inventario')
  ) {
    return 'inventario';
  }
  if (motive.includes('pago de ganancia')) return 'retiro';
  if (motive === 'ajuste' || motive === 'ajustes') return 'ajuste';

  return 'operativo';
}

export function expenseNatureOf(movement) {
  const stored = normalizeKey(movement?.expenseNature);
  if (NATURE_VALUES.has(stored)) return stored;
  return inferExpenseNature(movement);
}

export function isOperatingExpense(movement) {
  return (
    (Number(movement?.gasto) || 0) > 0 &&
    expenseNatureOf(movement) === 'operativo'
  );
}

export function expenseCategoryOf(movement) {
  if (!isOperatingExpense(movement)) return null;

  const key = normalizeKey(movement?.motivoGasto);
  const legacyOther =
    key === 'otros gastos' ||
    key === 'otros gastos operativos' ||
    key === OTHER_OPERATING_EXPENSE_CATEGORY.toLowerCase();

  if (legacyOther) return OTHER_OPERATING_EXPENSE_CATEGORY;
  return OPERATING_CATEGORY_BY_REASON[key] || OTHER_OPERATING_EXPENSE_CATEGORY;
}

export function nonOperatingCategoryOf(movement) {
  switch (expenseNatureOf(movement)) {
    case 'inventario':
      return 'Compra USD';
    case 'envio':
      return 'Envíos';
    case 'retiro':
      return 'Pago de ganancia';
    case 'ajuste':
      return 'Ajustes';
    default:
      return OTHER_OPERATING_EXPENSE_CATEGORY;
  }
}

export function expenseNatureLabel(movement) {
  const nature = expenseNatureOf(movement);
  const option = EXPENSE_NATURE_OPTIONS.find((item) => item.value === nature);
  return option?.label || 'Gasto operativo';
}
