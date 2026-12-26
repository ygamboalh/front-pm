import { useMemo, useState } from 'react';
import {
  TbBan,
  TbCalendar,
  TbClock,
  TbPackage,
  TbPhoto,
  TbShoppingBag,
  TbTruckDelivery,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Card from '@/shared/components/ui/Card';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDate, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { useMyOrders } from '@/features/orders/hooks';
import OrderProgress from '@/features/orders/components/OrderProgress';
import { buildOrderItemRows } from '@/features/orders/itemRows';
import { resolveStoreImage } from '../api';
import {
  useCancelOrderItem,
  useCancelStoreRequest,
  useStoreHistory,
} from '../hooks';

const CANCELED_STATUS = 'Cancelada por el usuario';

function RequestItem({ item, onCancel, cancelling }) {
  const image = resolveStoreImage(item.image);
  const noPrice =
    !(Number(item.price) > 0) &&
    (item.kind === 'reserva' || item.status === CANCELED_STATUS);

  return (
    <article className="rounded-2xl border border-store-line bg-store-surface p-2.5">
      <div className="flex gap-2.5">
        <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-store-soft">
          {image ? (
            <img
              src={image}
              alt={item.title}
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
              {item.title}
            </p>
            <Badge variant={deliveredStatusVariant(item.status)}>
              {item.status}
            </Badge>
          </div>

          <p className="mt-0.5 truncate text-[10px] text-store-ink-muted">
            {[item.kindLabel, item.category, item.shopName]
              .filter(Boolean)
              .join(' · ')}
          </p>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            {noPrice ? (
              <span className="text-xs font-semibold text-store-ink-soft">
                Precio por determinar
              </span>
            ) : (
              <span className="text-sm font-semibold tabular-nums text-store-price">
                {formatCup(item.price)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[10px] text-store-ink-muted">
              <TbCalendar size={11} aria-hidden="true" />
              {item.date ? formatDate(item.date) : 'Sin fecha'}
            </span>
          </div>

          {item.code ? (
            <p className="mt-0.5 truncate font-mono text-[10px] text-store-ink-faint">
              {item.code}
            </p>
          ) : null}

          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-store-ink-faint">
            <TbTruckDelivery size={11} aria-hidden="true" />
            {item.deliveredAt
              ? `Entregado: ${formatDate(item.deliveredAt)}`
              : item.status === CANCELED_STATUS
                ? 'Cancelada por el usuario'
                : item.kind === 'reserva'
                  ? 'Reserva pendiente de llegada'
                  : item.status
                    ? `Estado: ${item.status}`
                    : 'Entrega pendiente'}
          </p>
        </div>
      </div>

      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          disabled={cancelling}
          className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-600 transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
        >
          <TbBan size={14} aria-hidden="true" />
          {cancelling
            ? 'Cancelando…'
            : item.kind === 'pedido'
              ? 'Cancelar todo el pedido'
              : 'Cancelar solicitud'}
        </button>
      ) : null}
    </article>
  );
}

function OrderRequestCard({
  item,
  cancelling,
  onCancel,
  onCancelItem,
  cancellingItemKey,
}) {
  const order = item.order;
  const rows = buildOrderItemRows(order);
  const canCancelItem = order.status === 'Pendiente';

  return (
    <article className="rounded-2xl border border-store-line bg-store-surface p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
            Pedido
          </p>
          <p className="truncate font-mono text-[10px] text-store-ink-muted">
            {order.code}
          </p>
        </div>
        <Badge variant={deliveredStatusVariant(order.status)}>
          {order.status}
        </Badge>
      </div>

      <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-store-ink-muted">
        <TbCalendar size={11} aria-hidden="true" />
        {formatDateTime(order.createdAt)}
      </p>

      <OrderProgress status={order.status} className="mt-2" />

      <div className="mt-2 space-y-1.5">
        {rows.map((row, index) => {
          const cancellingThis =
            cancellingItemKey === `${order.id}:${index}`;

          return (
            <div
              key={row.key}
              className="flex gap-2 rounded-xl border border-store-line/70 bg-store-soft/40 p-1.5"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-store-surface">
                {row.image ? (
                  <img
                    src={row.image}
                    alt={row.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                    <TbPhoto size={22} aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-store-ink">
                    {row.name}
                  </p>
                  {row.agotado ? (
                    <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-semibold text-rose-700">
                      Agotado
                    </span>
                  ) : (
                    <p className="shrink-0 text-[11px] font-semibold tabular-nums text-store-price">
                      {formatCup(row.lineTotal)}
                    </p>
                  )}
                </div>
                <p className="text-[9px] text-store-ink-muted">
                  ×{formatNumber(row.quantity)} · {formatCup(row.unitPrice)} c/u
                </p>

                {row.discountTotal > 0 ? (
                  <p className="mt-0.5 text-[9px] leading-snug text-store-gain">
                    Descuentos −{formatCup(row.discountTotal)}
                    {row.local > 0
                      ? ` · Local −${formatCup(row.local)}`
                      : ''}
                    {row.product > 0
                      ? ` · Prod. −${formatCup(row.product)}${
                          row.productPercent > 0
                            ? ` (${row.productPercent}%)`
                            : ''
                        }`
                      : ''}
                    {row.client > 0
                      ? ` · Cliente −${formatCup(row.client)}${
                          Number(order.discountPercent) > 0
                            ? ` (${order.discountPercent}%)`
                            : ''
                        }`
                      : ''}
                  </p>
                ) : null}

                {canCancelItem && !row.agotado ? (
                  <button
                    type="button"
                    onClick={() => onCancelItem?.(order, index)}
                    disabled={cancellingThis}
                    aria-label={`Cancelar ${row.name}`}
                    className="mt-1 inline-flex items-center gap-1 text-[9px] font-semibold text-rose-600 transition hover:text-rose-700 disabled:cursor-wait disabled:opacity-60"
                  >
                    <TbBan size={12} aria-hidden="true" />
                    {cancellingThis ? 'Cancelando…' : 'Cancelar producto'}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2 rounded-xl border border-store-line bg-store-soft/50 px-2.5 py-1.5">
        <div>
          <p className="text-[9px] uppercase tracking-wide text-store-ink-faint">
            Total
          </p>
          <p className="text-sm font-semibold tabular-nums text-store-price">
            {formatCup(order.total ?? order.productPrice)}
          </p>
        </div>
        <div className="text-right">
          {Number(order.discountAmount) > 0 ? (
            <p className="text-[9px] font-medium text-store-gain">
              Descuento −{formatCup(order.discountAmount)}
            </p>
          ) : null}
          {Number(order.deliveryTax) > 0 ? (
            <p className="text-[9px] text-store-ink-faint">
              Envío {formatCup(order.deliveryTax)}
            </p>
          ) : null}
        </div>
      </div>

      {order.deliveryAddress ? (
        <p className="mt-1.5 line-clamp-2 text-[9px] leading-snug text-store-ink-faint">
          <span className="font-medium text-store-ink-muted">Dirección:</span>{' '}
          {order.deliveryAddress}
        </p>
      ) : null}

      <p className="mt-1 inline-flex items-center gap-1 text-[9px] text-store-ink-faint">
        <TbTruckDelivery size={11} aria-hidden="true" />
        {order.deliveredAt
          ? `Entregado: ${formatDate(order.deliveredAt)}`
          : order.status === CANCELED_STATUS
            ? 'Cancelada por el usuario'
            : 'Entrega pendiente'}
      </p>

      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          disabled={cancelling}
          className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-600 transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
        >
          <TbBan size={14} aria-hidden="true" />
          {cancelling ? 'Cancelando…' : 'Cancelar todo el pedido'}
        </button>
      ) : null}
    </article>
  );
}

function SectionCard({ title, description, icon: Icon, count, children }) {
  return (
    <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Icon size={17} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-store-ink">{title}</h2>
            <p className="text-[10px] text-store-ink-muted">{description}</p>
          </div>
        </div>
        <Badge variant="brand-light">{count}</Badge>
      </div>
      <div className="mt-3">{children}</div>
    </Card>
  );
}

function EmptyState({ children }) {
  return (
    <p className="rounded-xl border border-dashed border-store-line bg-store-soft/50 px-3 py-4 text-center text-[11px] text-store-ink-muted">
      {children}
    </p>
  );
}

export default function StoreProfileRequests() {
  const ordersQuery = useMyOrders();
  const historyQuery = useStoreHistory();
  const cancelRequest = useCancelStoreRequest();
  const cancelItem = useCancelOrderItem();
  const [filter, setFilter] = useState('pedidos');
  const [pendingCancel, setPendingCancel] = useState(null);

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const encargos = useMemo(
    () => historyQuery.data?.encargos ?? [],
    [historyQuery.data],
  );

  const pedidos = useMemo(
    () =>
      orders
        .filter(
          (order) =>
            order.status !== 'Reservado' && order.status !== CANCELED_STATUS,
        )
        .map((order) => ({
          id: order.id,
          type: 'order',
          kind: 'pedido',
          kindLabel: 'Pedido',
          order,
          title: order.productName || 'Producto',
          category: order.productCategory,
          code: order.code,
          price: order.total ?? order.productPrice,
          date: order.createdAt,
          status: order.status,
          deliveredAt: order.deliveredAt,
          image: order.image,
          cancellable: ['Pendiente', 'Confirmada'].includes(order.status),
        })),
    [orders],
  );

  const reservas = useMemo(
    () =>
      orders
        .filter((order) => order.status === 'Reservado')
        .map((order) => ({
          id: order.id,
          type: 'order',
          kind: 'reserva',
          kindLabel: 'Reserva',
          title: order.productName || 'Producto',
          category: order.productCategory,
          code: order.code,
          price: order.total ?? order.productPrice,
          date: order.createdAt,
          status: order.status,
          deliveredAt: order.deliveredAt,
          image: order.image,
          cancellable: true,
        })),
    [orders],
  );

  const encargosActivos = useMemo(
    () =>
      encargos
        .filter((item) => item.status !== CANCELED_STATUS)
        .map((item) => ({
          id: item.id,
          type: 'encargo',
          kind: 'encargo',
          kindLabel: 'Encargo',
          title: item.description || 'Encargo',
          category: item.category,
          shopName: item.shopName,
          price: item.price,
          date: item.date,
          status: item.status || 'Pendiente',
          deliveredAt: item.deliveredAt,
          image: item.image,
          cancellable: item.status !== 'Entregado',
        })),
    [encargos],
  );

  const canceladas = useMemo(() => {
    const canceledOrders = orders
      .filter((order) => order.status === CANCELED_STATUS)
      .map((order) => ({
        id: order.id,
        type: 'order',
        kind: 'pedido',
        kindLabel: 'Pedido',
        order,
        title: order.productName || 'Producto',
        category: order.productCategory,
        code: order.code,
        price: order.total ?? order.productPrice,
        date: order.createdAt,
        status: order.status,
        deliveredAt: order.deliveredAt,
        image: order.image,
        cancellable: false,
      }));

    const canceledEncargos = encargos
      .filter((item) => item.status === CANCELED_STATUS)
      .map((item) => ({
        id: item.id,
        type: 'encargo',
        kind: 'encargo',
        kindLabel: 'Encargo',
        title: item.description || 'Encargo',
        category: item.category,
        shopName: item.shopName,
        price: item.price,
        date: item.date,
        status: item.status,
        deliveredAt: item.deliveredAt,
        image: item.image,
        cancellable: false,
      }));

    return [...canceledOrders, ...canceledEncargos];
  }, [orders, encargos]);

  if (ordersQuery.isLoading || historyQuery.isLoading) {
    return <Skeleton light className="h-32 rounded-3xl" />;
  }

  const cancellingId =
    cancelRequest.isPending ? cancelRequest.variables?.documentId : null;

  const cancellingItemKey =
    cancelItem.isPending && cancelItem.variables
      ? `${cancelItem.variables.documentId}:${cancelItem.variables.itemIndex}`
      : null;

  const handleCancelItem = async (order, itemIndex) => {
    try {
      await cancelItem.mutateAsync({ documentId: order.id, itemIndex });
      toast.success('Producto cancelado');
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo cancelar el producto'),
      );
    }
  };

  const handleConfirmCancel = async () => {
    if (!pendingCancel) return;

    try {
      await cancelRequest.mutateAsync({
        type: pendingCancel.type,
        documentId: pendingCancel.id,
      });
      toast.success('Solicitud cancelada');
      setPendingCancel(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo cancelar la solicitud'),
      );
    }
  };

  return (
    <>
      <SectionCard
        title="Mis pedidos"
        description="Compras solicitadas desde la app"
        icon={TbShoppingBag}
        count={pedidos.length}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('pedidos')}
            className={
              filter === 'pedidos'
                ? 'rounded-full bg-brand-600 px-3 py-1 text-[11px] font-semibold text-white'
                : 'rounded-full border border-store-line bg-store-surface px-3 py-1 text-[11px] font-medium text-store-ink-soft'
            }
          >
            Pedidos
          </button>
          <button
            type="button"
            onClick={() => setFilter('canceladas')}
            className={
              filter === 'canceladas'
                ? 'rounded-full bg-brand-600 px-3 py-1 text-[11px] font-semibold text-white'
                : 'rounded-full border border-store-line bg-store-surface px-3 py-1 text-[11px] font-medium text-store-ink-soft'
            }
          >
            Canceladas por el usuario
          </button>
        </div>

        {filter === 'canceladas' ? (
          canceladas.length === 0 ? (
            <EmptyState>No tienes solicitudes canceladas por ti.</EmptyState>
          ) : (
            <div className="space-y-2">
              {canceladas.map((item) =>
                item.type === 'order' &&
                Array.isArray(item.order?.items) &&
                item.order.items.length > 0 ? (
                  <OrderRequestCard
                    key={`${item.type}-${item.id}`}
                    item={item}
                  />
                ) : (
                  <RequestItem key={`${item.type}-${item.id}`} item={item} />
                ),
              )}
            </div>
          )
        ) : pedidos.length === 0 ? (
          <EmptyState>
            Todavía no has solicitado ninguna compra desde la app.
          </EmptyState>
        ) : (
          <div className="space-y-2">
            {pedidos.map((item) =>
              Array.isArray(item.order?.items) &&
              item.order.items.length > 0 ? (
                <OrderRequestCard
                  key={`pedido-${item.id}`}
                  item={item}
                  cancelling={cancellingId === item.id}
                  onCancel={
                    item.cancellable
                      ? () => setPendingCancel(item)
                      : undefined
                  }
                  onCancelItem={handleCancelItem}
                  cancellingItemKey={cancellingItemKey}
                />
              ) : (
                <RequestItem
                  key={`pedido-${item.id}`}
                  item={item}
                  cancelling={cancellingId === item.id}
                  onCancel={
                    item.cancellable
                      ? () => setPendingCancel(item)
                      : undefined
                  }
                />
              ),
            )}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Mis reservas"
        description="Productos en camino que apartaste"
        icon={TbClock}
        count={reservas.length}
      >
        {reservas.length === 0 ? (
          <EmptyState>No tienes reservas de productos en camino.</EmptyState>
        ) : (
          <div className="space-y-2">
            {reservas.map((item) => (
              <RequestItem
                key={`reserva-${item.id}`}
                item={item}
                cancelling={cancellingId === item.id}
                onCancel={() => setPendingCancel(item)}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Mis encargos"
        description="Encargos asociados a tu teléfono"
        icon={TbPackage}
        count={encargosActivos.length}
      >
        {encargosActivos.length === 0 ? (
          <EmptyState>No tienes encargos activos.</EmptyState>
        ) : (
          <div className="space-y-2">
            {encargosActivos.map((item) => (
              <RequestItem
                key={`encargo-${item.id}`}
                item={item}
                cancelling={cancellingId === item.id}
                onCancel={
                  item.cancellable
                    ? () => setPendingCancel(item)
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        onClose={() => setPendingCancel(null)}
        onConfirm={handleConfirmCancel}
        title="Cancelar solicitud"
        description={
          pendingCancel
            ? pendingCancel.type === 'order'
              ? `Vas a cancelar todo el pedido "${pendingCancel.title}". Quedará en Canceladas por el usuario y los productos volverán a estar visibles en la tienda.`
              : `Vas a cancelar "${pendingCancel.title}". La solicitud quedará en Canceladas por el usuario.`
            : ''
        }
        confirmLabel="Sí, cancelar"
        loading={cancelRequest.isPending}
      />
    </>
  );
}
