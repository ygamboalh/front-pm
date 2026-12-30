export const queryKeys = {
  auth: {
    me: ['auth', 'me'],
  },
  dashboard: {
    overview: ['dashboard', 'overview'],
    soldHistory: ['dashboard', 'sold-history'],
  },
  configurations: {
    all: ['configurations'],
    current: ['configurations', 'current'],
    list: (params) => ['configurations', 'list', params],
  },
  encargos: {
    all: ['encargos'],
    list: (params) => ['encargos', 'list', params],
  },
  shoppings: {
    all: ['shoppings'],
    list: (params) => ['shoppings', 'list', params],
    open: ['shoppings', 'open'],
    encargos: (shoppingId) => ['shoppings', 'encargos', shoppingId],
    encargosAll: (shoppingId) => ['shoppings', 'encargos-all', shoppingId],
    encargoCounts: (ids) => ['shoppings', 'encargo-counts', ids],
    encargoCountsRoot: ['shoppings', 'encargo-counts'],
    openProduct: ['shoppings', 'open-product'],
    products: (shoppingId) => ['shoppings', 'products', shoppingId],
    productStats: (ids) => ['shoppings', 'product-stats', ids],
    productStatsRoot: ['shoppings', 'product-stats'],
  },
  orders: {
    all: ['orders'],
    list: (params) => ['orders', 'list', params],
    mine: ['orders', 'mine'],
    messenger: ['orders', 'messenger'],
    messengers: ['orders', 'messengers'],
    gestores: ['orders', 'gestores'],
  },
  gestorSales: {
    all: ['gestor-sales'],
    settings: ['gestor-sales', 'settings'],
    mine: ['gestor-sales', 'mine'],
    admin: (filters = {}) => ['gestor-sales', 'admin', filters],
  },
  gestorPayments: {
    all: ['gestor-payments'],
    mine: ['gestor-payments', 'mine'],
    admin: (filters = {}) => ['gestor-payments', 'admin', filters],
  },
  products: {
    all: ['products'],
    stats: (status) => ['products', 'stats', status || 'all'],
    salesSummary: ['products', 'sales-summary'],
    purchases: ['products', 'purchases'],
    list: (params) => ['products', 'list', params],
    gestorMine: ['products', 'gestor-mine'],
    gestorAdmin: (gestorDocumentId = '') => [
      'products',
      'gestor-admin',
      gestorDocumentId,
    ],
  },
  reports: {
    all: ['reports'],
    monthly: ['reports', 'monthly'],
    monthlyPreviewRoot: ['reports', 'monthly-preview'],
    monthlyPreview: (year, month) => [
      'reports',
      'monthly-preview',
      year,
      month,
    ],
  },
  types: {
    all: ['types'],
  },
  storefront: {
    all: ['storefront'],
  },
  cash: {
    all: ['cash'],
  },
  taxes: {
    all: ['taxes'],
    list: (params) => ['taxes', 'list', params],
  },
  clients: {
    all: ['clients'],
    history: ['clients', 'history'],
  },
  notifications: {
    mine: ['notifications', 'mine'],
  },
};
