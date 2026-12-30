import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  isClientUser,
  isGestorUser,
  isMessengerUser,
} from '@/features/auth/utils';
import { useAuthStore } from '@/features/auth/store/authStore';

export default function ProtectedRoute() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (isClientUser(user)) {
    return <Navigate to="/tienda-online?tab=profile" replace />;
  }

  if (isMessengerUser(user)) {
    return <Navigate to="/tienda-online?tab=pedidos" replace />;
  }

  if (isGestorUser(user)) {
    return <Navigate to="/tienda-online?tab=gestor" replace />;
  }

  return <Outlet />;
}
