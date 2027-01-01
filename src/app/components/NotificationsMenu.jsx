import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  TbBell,
  TbCircleCheck,
  TbPackage,
  TbSettings,
  TbShoppingBag,
  TbShoppingCart,
  TbTag,
  TbTruckDelivery,
} from 'react-icons/tb';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { fetchDashboardOverview } from '@/features/dashboard/api';
import { useOrders } from '@/features/orders/hooks';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from '@/features/notifications/hooks';

const NOTIFICATION_ICONS = {
  order_new: TbShoppingBag,
  order_status: TbTruckDelivery,
  encargo_status: TbPackage,
  discount_new: TbTag,
};

const NOTIFICATION_TONES = {
  order_new: 'bg-gain/10 text-gain',
  order_status: 'bg-brand-500/10 text-brand-300',
  encargo_status: 'bg-price/10 text-price',
  discount_new: 'bg-percent/10 text-percent',
};

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: fetchDashboardOverview,
    staleTime: 60 * 1000,
    retry: 1,
  });
  const notificationsQuery = useMyNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  const counts = data?.counts ?? { total: 0, pending: 0, delivered: 0 };
  const openShopping = data?.openShopping ?? null;
  const configuration = data?.configuration ?? null;
  const ordersQuery = useOrders({ status: 'Pendiente' });
  const pendingOrders = ordersQuery.data ?? [];
  const hasQuickAlerts =
    counts.pending > 0 ||
    pendingOrders.length > 0 ||
    Boolean(openShopping) ||
    !configuration;
  const hasAlerts = hasQuickAlerts || unreadCount > 0;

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

  const handleOpenNotification = (item) => {
    setOpen(false);
    if (!item.read) {
      markRead.mutate(item.documentId || item.id);
    }
    if (item.url) navigate(item.url);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label="Notificaciones"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/40 bg-orange-500/10 text-orange-500 transition hover:border-orange-400 hover:bg-orange-500/15 hover:text-orange-400"
      >
        <TbBell size={18} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[9px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : hasAlerts ? (
          <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-brand-400" />
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl animate-scale-in">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Notificaciones</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="text-[11px] font-medium text-brand-300 transition hover:text-brand-200 disabled:opacity-60"
              >
                Marcar leídas
              </button>
            ) : (
              <span className="text-[11px] text-ink-faint">Resumen</span>
            )}
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            <ul className="divide-y divide-line">
              {notifications.map((item) => {
                const Icon = NOTIFICATION_ICONS[item.type] || TbBell;
                const tone =
                  NOTIFICATION_TONES[item.type] || 'bg-surface-hover text-ink-muted';

                return (
                  <li key={item.documentId || item.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenNotification(item)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-hover',
                        !item.read && 'bg-brand-500/[0.06]',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                          tone,
                        )}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              'block text-sm',
                              item.read
                                ? 'font-medium text-ink-soft'
                                : 'font-semibold text-ink',
                            )}
                          >
                            {item.title}
                          </span>
                          {!item.read ? (
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
                          ) : null}
                        </span>
                        {item.body ? (
                          <span className="mt-0.5 block text-xs text-ink-muted">
                            {item.body}
                          </span>
                        ) : null}
                        {item.createdAt ? (
                          <span className="mt-1 block text-[10px] text-ink-faint">
                            {formatDateTime(item.createdAt)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {notifications.length > 0 && hasQuickAlerts ? (
              <div className="border-t border-line bg-canvas/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                Resumen
              </div>
            ) : null}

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
        </div>
      ) : null}
    </div>
  );
}
