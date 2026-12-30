import { createBrowserRouter, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import RootLayout from './layouts/RootLayout';
import ProtectedRoute from './components/ProtectedRoute';
import RouteErrorPage from './components/RouteErrorPage';
import NotFoundPage from './pages/NotFoundPage';
import { lazyWithReload } from './lazyWithReload';

const LoginPage = lazyWithReload(() => import('@/features/auth/pages/LoginPage'));
const DashboardPage = lazyWithReload(
  () => import('@/features/dashboard/pages/DashboardPage'),
);
const InformesPage = lazyWithReload(
  () => import('@/features/informes/pages/InformesPage'),
);
const InformesMensualesPage = lazyWithReload(
  () => import('@/features/informes/pages/InformesMensualesPage'),
);
const EncargosPage = lazyWithReload(
  () => import('@/features/encargos/pages/EncargosPage'),
);
const OrdersPage = lazyWithReload(() => import('@/features/orders/pages/OrdersPage'));
const MessengersPage = lazyWithReload(
  () => import('@/features/orders/pages/MessengersPage'),
);
const MessengerPreviewPage = lazyWithReload(
  () => import('@/features/orders/pages/MessengerPreviewPage'),
);
const GestoresPage = lazyWithReload(
  () => import('@/features/orders/pages/GestoresPage'),
);
const GestorPreviewPage = lazyWithReload(
  () => import('@/features/orders/pages/GestorPreviewPage'),
);
const GestorSaleRequestsPage = lazyWithReload(
  () => import('@/features/gestor-sales/pages/GestorSaleRequestsPage'),
);
const GestorPaymentsPage = lazyWithReload(
  () => import('@/features/gestor-sales/pages/GestorPaymentsPage'),
);

const ComprasPage = lazyWithReload(
  () => import('@/features/compras/pages/ComprasPage'),
);
const MisComprasPage = lazyWithReload(
  () => import('@/features/compras/pages/MisComprasPage'),
);
const CajaPage = lazyWithReload(() => import('@/features/caja/pages/CajaPage'));
const ProductosPage = lazyWithReload(
  () => import('@/features/productos/pages/ProductosPage'),
);
const ClientesPage = lazyWithReload(
  () => import('@/features/clientes/pages/ClientesPage'),
);
const ImpuestosPage = lazyWithReload(
  () => import('@/features/impuestos/pages/ImpuestosPage'),
);
const ConfiguracionPage = lazyWithReload(
  () => import('@/features/configuracion/pages/ConfiguracionPage'),
);
const DesignSystemPage = lazyWithReload(() => import('./pages/DesignSystemPage'));
const TiendaOnlinePage = lazyWithReload(
  () => import('@/features/tienda-online/pages/TiendaOnlinePage'),
);
const StoreProductDetailPage = lazyWithReload(
  () => import('@/features/tienda-online/pages/StoreProductDetailPage'),
);
const StoreRegisterPage = lazyWithReload(
  () => import('@/features/tienda-online/pages/StoreRegisterPage'),
);
const StoreDownloadPage = lazyWithReload(
  () => import('@/features/tienda-online/pages/StoreDownloadPage'),
);

export const router = createBrowserRouter([
  {
    path: '/tienda-online',
    element: <TiendaOnlinePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/tienda-online/producto/:productId',
    element: <StoreProductDetailPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/tienda-online/registro',
    element: <StoreRegisterPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/descargar',
    element: <StoreDownloadPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/login',
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'informes', element: <InformesPage /> },
          { path: 'informes-mensuales', element: <InformesMensualesPage /> },
          { path: 'encargos', element: <EncargosPage /> },
          { path: 'pedidos', element: <OrdersPage /> },
          { path: 'mensajeros', element: <MessengersPage /> },
          { path: 'vista-mensajero', element: <MessengerPreviewPage /> },
          { path: 'gestores', element: <GestoresPage /> },
          { path: 'solicitudes-venta', element: <GestorSaleRequestsPage /> },
          { path: 'pagos-gestores', element: <GestorPaymentsPage /> },
          { path: 'vista-gestor', element: <GestorPreviewPage /> },
          { path: 'compras', element: <ComprasPage /> },
          { path: 'mis-compras', element: <MisComprasPage /> },
          { path: 'caja', element: <CajaPage /> },
          { path: 'tienda', element: <ProductosPage mode="tienda" /> },
          { path: 'comprados', element: <ProductosPage mode="comprados" /> },
          { path: 'vendidos', element: <ProductosPage mode="vendidos" /> },
          { path: 'clientes', element: <ClientesPage /> },
          { path: 'productos', element: <Navigate to="/tienda" replace /> },
          { path: 'impuestos', element: <ImpuestosPage /> },
          { path: 'configuracion', element: <ConfiguracionPage /> },
          ...(import.meta.env.DEV
            ? [{ path: 'dev/ui', element: <DesignSystemPage /> }]
            : []),
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage />, errorElement: <RouteErrorPage /> },
]);
