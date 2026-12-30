import { useNavigate } from 'react-router-dom';
import {
  TbBell,
  TbPackage,
  TbShoppingBag,
  TbTag,
  TbTruckDelivery,
} from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import { formatDateTime } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from '@/features/notifications/hooks';

const NOTIFICATION_ICONS = {
  order_new: TbShoppingBag,
  order_status: TbTruckDelivery,
  order_assigned: TbTruckDelivery,
  encargo_status: TbPackage,
  discount_new: TbTag,
};

const NOTIFICATION_TONES = {
  order_new: 'bg-emerald-50 text-store-gain',
  order_status: 'bg-blue-50 text-brand-700',
  order_assigned: 'bg-orange-50 text-orange-700',
  encargo_status: 'bg-amber-50 text-store-price',
  discount_new: 'bg-violet-50 text-store-percent',
};

export default function StoreNotificationsModal({ open, onClose }) {
  const navigate = useNavigate();
  const notificationsQuery = useMyNotifications(open);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  const handleOpenNotification = (item) => {
    if (!item.read) {
      markRead.mutate(item.documentId || item.id);
    }
    onClose();
    if (item.url) navigate(item.url);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Notificaciones"
      description={
        unreadCount > 0
          ? `Tienes ${unreadCount} ${unreadCount === 1 ? 'notificación sin leer' : 'notificaciones sin leer'}`
          : 'Tus avisos de pedidos, encargos y rebajas'
      }
      size="md"
      variant="light"
      footer={
        unreadCount > 0 ? (
          <Button
            size="sm"
            variant="secondary-light"
            onClick={() => markAllRead.mutate()}
            loading={markAllRead.isPending}
          >
            Marcar todas como leídas
          </Button>
        ) : null
      }
    >
      {notificationsQuery.isLoading ? (
        <p className="py-8 text-center text-xs text-store-ink-muted">
          Cargando notificaciones…
        </p>
      ) : notifications.length === 0 ? (
        <p className="py-8 text-center text-xs text-store-ink-muted">
          No tienes notificaciones por ahora.
        </p>
      ) : (
        <ul className="divide-y divide-store-line">
          {notifications.map((item) => {
            const Icon = NOTIFICATION_ICONS[item.type] || TbBell;
            const tone =
              NOTIFICATION_TONES[item.type] || 'bg-store-soft text-store-ink-muted';

            return (
              <li key={item.documentId || item.id}>
                <button
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-store-soft/60',
                    !item.read && 'bg-amber-50/70',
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
                          'block text-xs',
                          item.read
                            ? 'font-medium text-store-ink-soft'
                            : 'font-semibold text-store-ink',
                        )}
                      >
                        {item.title}
                      </span>
                      {!item.read ? (
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      ) : null}
                    </span>
                    {item.body ? (
                      <span className="mt-0.5 block text-[11px] leading-snug text-store-ink-muted">
                        {item.body}
                      </span>
                    ) : null}
                    {item.createdAt ? (
                      <span className="mt-1 block text-[10px] text-store-ink-faint">
                        {formatDateTime(item.createdAt)}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
