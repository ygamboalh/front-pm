import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { TbBell, TbCircleCheck, TbShoppingBag, TbShoppingCart, TbSettings } from 'react-icons/tb';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate, formatNumber } from '@/shared/lib/formatters';
import { fetchDashboardOverview } from '@/features/dashboard/api';
import { useOrders } from '@/features/orders/hooks';

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const { data } = useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: fetchDashboardOverview,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const counts = data?.counts ?? { total: 0, pending: 0, delivered: 0 };
  const openShopping = data?.openShopping ?? null;
  const configuration = data?.configuration ?? null;
  const ordersQuery = useOrders({ status: 'Pendiente' });
  const pendingOrders = ordersQuery.data ?? [];
  const hasAlerts =
    counts.pending > 0 ||
    pendingOrders.length > 0 ||
    Boolean(openShopping) ||
    !configuration;

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label="Notificaciones"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted transition hover:bg-surface-hover hover:text-ink"
      >
        <TbBell size={18} aria-hidden="true" />
        {hasAlerts ? (
          <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-brand-400" />
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl animate-scale-in">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Notificaciones</p>
            <span className="text-[11px] text-ink-faint">Resumen</span>
          </div>

          <ul className="divide-y divide-line">
            {pendingOrders.length > 0 ? (
              <li>
                <Link
                  to="/pedidos"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-surface-hover"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gain/10 text-gain">
                    <TbShoppingBag size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      {formatNumber(pendingOrders.length)}{' '}
                      {pendingOrders.length === 1
                        ? 'pedido nuevo'
                        : 'pedidos nuevos'}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Clientes esperando confirmación de compra.
                    </span>
                  </span>
                </Link>
              </li>
            ) : null}

            {counts.pending > 0 ? (
              <li>
                <Link
                  to="/encargos"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-surface-hover"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-price/10 text-price">
                    <TbShoppingCart size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      {formatNumber(counts.pending)} encargos pendientes
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Revísalos y actualiza su estado de entrega.
                    </span>
                  </span>
                </Link>
              </li>
            ) : null}

            {openShopping ? (
              <li>
                <Link
                  to="/compras"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-surface-hover"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-300">
                    <TbShoppingCart size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      Compra abierta desde {formatDate(openShopping.shoppingCreatedAt)}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Puedes seguir añadiendo encargos o cerrarla.
                    </span>
                  </span>
                </Link>
              </li>
            ) : null}

            {!configuration ? (
              <li>
                <Link
                  to="/configuracion"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-surface-hover"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-price/10 text-price">
                    <TbSettings size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      Falta la configuración del negocio
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Define el Zelle y la libra para calcular precios.
                    </span>
                  </span>
                </Link>
              </li>
            ) : null}

            {!hasAlerts ? (
              <li className="flex items-center gap-3 px-4 py-5 text-sm text-ink-muted">
                <TbCircleCheck size={18} className="text-gain" aria-hidden="true" />
                Todo al día. No tienes avisos.
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
