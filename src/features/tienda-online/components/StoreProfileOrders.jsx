import {
  TbCalendar,
  TbPackage,
  TbPhoto,
  TbShoppingBag,
  TbTruckDelivery,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import Card from '@/shared/components/ui/Card';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { formatCup, formatDate } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { useMyOrders } from '@/features/orders/hooks';
import OrderProgress from '@/features/orders/components/OrderProgress';
import { resolveStoreImage } from '../api';

function OrderItem({ order }) {
  const image = resolveStoreImage(order.image);

  return (
    <article className="flex gap-2.5 rounded-2xl border border-store-line bg-store-surface p-2.5">
      <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-store-soft">
        {image ? (
          <img
            src={image}
            alt={order.productName || 'Pedido'}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <TbPhoto size={26} className="text-store-ink-faint" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-xs font-semibold leading-snug text-store-ink">
            {order.productName || 'Producto'}
          </p>
          <Badge variant={deliveredStatusVariant(order.status)}>
            {order.status}
          </Badge>
        </div>

        <p className="mt-0.5 truncate text-[10px] text-store-ink-muted">
          {order.code}
          {order.productCategory ? ` · ${order.productCategory}` : ''}
        </p>

        {Array.isArray(order.items) && order.items.length > 0 ? (
          <ul className="mt-1 space-y-0.5">
            {order.items.map((item, index) => (
              <li
                key={`${item.productDocumentId || index}`}
                className="flex justify-between gap-2 text-[10px] text-store-ink-muted"
              >
                <span className="line-clamp-1">
                  {item.productName} × {item.quantity}
                  {item.agotado ? ' · Agotado' : ''}
                </span>
                <span
                  className={
                    item.agotado
                      ? 'shrink-0 font-semibold text-store-danger'
                      : 'shrink-0 tabular-nums'
                  }
                >
                  {item.agotado
                    ? 'Agotado'
                    : formatCup(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {order.status === 'Reservado' ? (
            <span className="text-xs font-semibold text-store-ink-soft">
              Precio por determinar
            </span>
          ) : (
            <span className="text-sm font-semibold tabular-nums text-store-price">
              {formatCup(order.total ?? order.productPrice)}
            </span>
          )}
          {Number(order.deliveryTax) > 0 ? (
            <span className="text-[10px] text-store-ink-faint">
              incluye envío
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-[10px] text-store-ink-muted">
            <TbCalendar size={11} aria-hidden="true" />
            {order.createdAt ? formatDate(order.createdAt) : 'Sin fecha'}
          </span>
        </div>

        <OrderProgress status={order.status} className="mt-2" />

        {Number(order.discountPercent) > 0 &&
        !(Array.isArray(order.items) && order.items.length > 0) ? (
          <p className="text-[10px] font-medium text-store-gain">
            {order.discountLabel || 'Descuento'} {order.discountPercent}%: -
            {formatCup(order.discountAmount)}
          </p>
        ) : null}
        {Number(order.discountPercent) === 0 &&
        Number(order.discountAmount) > 0 &&
        !(Array.isArray(order.items) && order.items.length > 0) ? (
          <p className="text-[10px] font-medium text-store-gain">
            {order.discountLabel || 'Descuento'}: -
            {formatCup(order.discountAmount)}
          </p>
        ) : null}
        {Number(order.pointsEarned) > 0 ? (
          <p className="text-[10px] font-medium text-brand-700">
            +{order.pointsEarned} puntos ganados
          </p>
        ) : null}

        <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-store-ink-faint">
          <TbTruckDelivery size={11} aria-hidden="true" />
          {order.deliveredAt
            ? `Entregado: ${formatDate(order.deliveredAt)}`
            : order.status === 'Cancelada'
              ? 'Pedido cancelado'
              : order.status === 'Reservado'
                ? 'Reserva pendiente de llegada'
                : order.status === 'En camino'
                  ? 'En camino con el mensajero'
                  : 'Entrega pendiente'}
        </p>

        {order.deliveryAddress ? (
          <p className="mt-1 line-clamp-2 text-[10px] text-store-ink-faint">
            <span className="font-medium text-store-ink-muted">Dirección:</span>{' '}
            {order.deliveryAddress}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export default function StoreProfileOrders() {
  const ordersQuery = useMyOrders();
  const orders = ordersQuery.data ?? [];

  if (ordersQuery.isLoading) {
    return <Skeleton light className="h-32 rounded-3xl" />;
  }

  if (ordersQuery.isError) {
    return (
      <Card className="!border-store-line !bg-store-surface p-4 text-center shadow-store-card">
        <p className="text-xs font-medium text-store-ink">
          No se pudieron cargar tus pedidos
        </p>
      </Card>
    );
  }

  return (
    <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <TbShoppingBag size={17} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-store-ink">Mis pedidos</h2>
            <p className="text-[10px] text-store-ink-muted">
              Compras solicitadas desde la app
            </p>
          </div>
        </div>
        <Badge variant="brand-light">{orders.length}</Badge>
      </div>

      {orders.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-store-line bg-store-soft/50 px-3 py-4 text-center text-[11px] text-store-ink-muted">
          Todavía no has solicitado ninguna compra desde la app.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {orders.map((order) => (
            <OrderItem key={order.id} order={order} />
          ))}
        </div>
      )}
    </Card>
  );
}
