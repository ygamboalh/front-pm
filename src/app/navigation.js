import {
  TbAdjustmentsHorizontal,
  TbBasket,
  TbBuildingStore,
  TbCalendarMonth,
  TbCash,
  TbClipboardList,
  TbLayoutDashboard,
  TbPackage,
  TbPalette,
  TbReceipt,
  TbReportAnalytics,
  TbShoppingBag,
  TbShoppingCart,
  TbTag,
  TbTruckDelivery,
  TbUsers,
  TbWallet,
  TbWorld,
} from 'react-icons/tb';

const BASE_NAV_GROUPS = [
  {
    label: 'General',
    items: [
      { to: '/', label: 'Dashboard', icon: TbLayoutDashboard, end: true },
      { to: '/informes', label: 'Informes', icon: TbReportAnalytics },
      {
        to: '/informes-mensuales',
        label: 'Informes mensuales',
        icon: TbCalendarMonth,
      },
      {
        to: '/tienda-online',
        label: 'Tienda online',
        icon: TbWorld,
        newTab: true,
      },
    ],
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/encargos', label: 'Encargos', icon: TbPackage },
      { to: '/pedidos', label: 'Pedidos', icon: TbShoppingBag },
      { to: '/mensajeros', label: 'Mensajeros', icon: TbUsers },
      {
        to: '/vista-mensajero',
        label: 'Vista mensajero',
        icon: TbTruckDelivery,
      },
      { to: '/gestores', label: 'Gestores de venta', icon: TbTag },
      {
        to: '/solicitudes-venta',
        label: 'Solicitudes de venta',
        icon: TbClipboardList,
      },
      {
        to: '/pagos-gestores',
        label: 'Pagos a gestores',
        icon: TbWallet,
      },
      {
        to: '/vista-gestor',
        label: 'Vista gestor',
        icon: TbTag,
      },
      { to: '/compras', label: 'Compras', icon: TbShoppingCart },
      { to: '/mis-compras', label: 'Mis compras', icon: TbBasket },
      { to: '/caja', label: 'Caja', icon: TbCash },
    ],
  },
  {
    label: 'Catálogo',
    items: [
      { to: '/tienda', label: 'Tienda', icon: TbBuildingStore },
      { to: '/comprados', label: 'Comprados', icon: TbShoppingCart },
      { to: '/vendidos', label: 'Vendidos', icon: TbCash },
      { to: '/clientes', label: 'Clientes', icon: TbUsers },
    ],
  },
  {
    label: 'Finanzas',
    items: [
      { to: '/impuestos', label: 'Impuestos', icon: TbReceipt },
      { to: '/configuracion', label: 'Configuración', icon: TbAdjustmentsHorizontal },
    ],
  },
];

const DEV_NAV_GROUP = import.meta.env.DEV
  ? [
      {
        label: 'Desarrollo',
        items: [{ to: '/dev/ui', label: 'Sistema UI', icon: TbPalette }],
      },
    ]
  : [];

export const NAV_GROUPS = [...BASE_NAV_GROUPS, ...DEV_NAV_GROUP];

export function findPageTitle(pathname) {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const matches =
        item.to === pathname || (item.to !== '/' && pathname.startsWith(`${item.to}/`));
      if (matches) return item.label;
    }
  }
  return 'Panel';
}

export function findPageGroup(pathname) {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const matches =
        item.to === pathname || (item.to !== '/' && pathname.startsWith(`${item.to}/`));
      if (matches) return group.label;
    }
  }
  return 'General';
}
