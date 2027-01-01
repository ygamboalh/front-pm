import { useMemo, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbCircleCheck,
  TbClock,
  TbMapPin,
  TbPackage,
  TbPhone,
  TbRefresh,
  TbTruckDelivery,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { formatCup, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import OrderProgress from './OrderProgress';
import { buildOrderItemRows } from '../itemRows';
import {
  deliveryZoneLabel,
  sortOrdersForMessenger,
  summarizeMessengerOrders,
} from '../messenger';

function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function StatusBadge({ status }) {
  if (status === 'Entregada') {
    return <Badge variant="success-light">Entregada</Badge>;
  }
  if (status === 'En camino') {
    return <Badge variant="warning-light">En camino</Badge>;
  }
  if (status === 'Confirmada') {
    return <Badge variant="brand-light">Confirmada</Badge>;
  }
  return <Badge variant="neutral-light">{status || 'Pedido'}</Badge>;
}

function StatTile({ icon: Icon, label, value, hint, tone = 'text-store-ink' }) {
  return (
    <div className="rounded-2xl bg-white/75 px-2.5 py-2 shadow-sm ring-1 ring-inset ring-white/60 backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        <Icon size={14} aria-hidden="true" className="text-slate-700" />
        <p className="text-[8px] font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </p>
      </div>
      <p className={cn('mt-1 text-base font-bold leading-none tabular-nums', tone)}>
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[9px] leading-tight text-slate-600">{hint}</p>
      ) : null}
    </div>
  );
}

function OrderItems({ order }) {
  const rows = buildOrderItemRows(order);

  if (rows.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-store-line bg-store-soft/50 p-2.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-store-surface text-store-ink-faint">
          <TbPackage size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-xs font-semibold text-store-ink">
            {order.productName || 'Producto'}
          </p>
          <p className="text-[10px] text-store-ink-muted">
            {order.productCategory || 'Sin categoría'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {rows.map((row) => (
        <div
          key={row.key}
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border p-2',
            row.agotado
              ? 'border-rose-200 bg-rose-50/70'
              : 'border-store-line bg-store-soft/40',
          )}
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-store-soft">
            {row.image ? (
              <img
                src={row.image}
                alt={row.name}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                <TbPackage size={20} aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-store-ink">
                {row.name}
              </p>
              {row.agotado ? (
                <Badge
                  variant="danger-light"
                  className="shrink-0 !px-1.5 !py-0 !text-[9px]"
                >
                  Agotado
                </Badge>
              ) : (
                <p className="shrink-0 text-[11px] font-semibold tabular-nums text-store-price">
                  {formatCup(row.lineTotal)}
                </p>
              )}
            </div>
            <p className="mt-0.5 text-[9px] text-store-ink-muted">
              ×{formatNumber(row.quantity)} · {formatCup(row.unitPrice)} c/u
              {row.category ? ` · ${row.category}` : ''}
            </p>
            {row.discountTotal > 0 ? (
              <p className="mt-0.5 text-[9px] font-medium text-store-gain">
                Descuento −{formatCup(row.discountTotal)}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function OrderCard({ order, onDeliver, deliveringId = null, preview = false }) {
  const phone = phoneDigits(order.clientPhoneNumber);
  const whatsappDigits = phone.length >= 8 ? phone : '';
  const callHref = phone ? `tel:${order.clientPhoneNumber}` : null;
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Hola ${order.clientName || ''}, soy tu mensajero de Primera Mano. Voy con tu pedido ${order.code || ''}.`,
      )}`
    : null;
  const mapHref = order.deliveryAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        order.deliveryAddress,
      )}`
    : null;
  const isDelivered = order.status === 'Entregada';
  const isNew =
    !isDelivered &&
    !order.messengerSeenAt &&
    ['Confirmada', 'En camino'].includes(order.status);
  const isDelivering = deliveringId === order.id;
  const discount = Number(order.discountAmount) || 0;

  return (
    <article
      className={cn(
        'overflow-hidden rounded-3xl border bg-store-surface shadow-store-card',
        isDelivered
          ? 'border-emerald-200'
          : order.status === 'En camino'
            ? 'border-orange-300'
            : 'border-sky-200',
      )}
    >
      <div
        className={cn(
          'h-1.5 w-full',
          isDelivered
            ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
            : order.status === 'En camino'
              ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600'
              : 'bg-gradient-to-r from-sky-400 to-blue-600',
        )}
      />

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-mono text-[10px] font-semibold text-store-ink-faint">
                {order.code || 'PEDIDO'}
              </p>
              {isNew ? (
                <span className="rounded-full bg-orange-500 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
                  Nuevo
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={order.status} />
              {order.orderType === 'gestor_delivery' ? (
                <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-violet-700">
                  Entrega gestor
                </span>
              ) : null}
              {order.assignedAt && !isDelivered ? (
                <span className="text-[9px] text-store-ink-faint">
                  Asignado {formatDateTime(order.assignedAt)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 rounded-2xl bg-emerald-50 px-2.5 py-1.5 text-right ring-1 ring-inset ring-emerald-200">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-emerald-700">
              Ganas
            </p>
            <p className="text-base font-bold leading-tight tabular-nums text-store-gain">
              {formatCup(order.messengerFee)}
            </p>
          </div>
        </div>

        <OrderProgress status={order.status} className="mt-3" />
      </div>

      <div className="mx-3 rounded-2xl border border-store-line bg-store-soft/50 p-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-store-ink-faint">
              Cliente
            </p>
            <p className="truncate text-sm font-semibold text-store-ink">
              {order.clientName || 'Cliente'}
            </p>
            <p className="mt-0.5 text-[11px] text-store-ink-muted">
              {order.clientPhoneNumber || 'Sin teléfono'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {callHref ? (
              <a
                href={callHref}
                aria-label={`Llamar a ${order.clientName || 'el cliente'}`}
                title="Llamar al cliente"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 active:scale-95"
              >
                <TbPhone size={18} aria-hidden="true" />
              </a>
            ) : null}
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                aria-label={`Escribir por WhatsApp a ${order.clientName || 'el cliente'}`}
                title="WhatsApp al cliente"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-white shadow-sm transition hover:bg-[#1ebe5b] active:scale-95"
              >
                <TbBrandWhatsapp size={20} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>

        <div className="mt-2 flex items-start gap-2 border-t border-store-line/70 pt-2">
          <TbMapPin
            size={16}
            className="mt-0.5 shrink-0 text-brand-700"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium leading-snug text-store-ink">
              {order.deliveryAddress || 'Dirección por confirmar'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold text-brand-700 ring-1 ring-inset ring-store-line">
                {deliveryZoneLabel(order.deliveryZone)}
              </span>
              {mapHref ? (
                <a
                  href={mapHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[9px] font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2"
                >
                  Ver mapa
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-3 mt-2">
        <p className="mb-1.5 text-[8px] font-semibold uppercase tracking-wide text-store-ink-faint">
          Productos
        </p>
        <OrderItems order={order} />
      </div>

      <div className="mx-3 mt-2 rounded-2xl bg-store-soft px-2.5 py-2">
        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-[8px] font-semibold uppercase tracking-wide text-store-ink-faint">
              Productos
            </p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-store-ink">
              {formatCup(order.productPrice)}
            </p>
          </div>
          <div>
            <p className="text-[8px] font-semibold uppercase tracking-wide text-store-ink-faint">
              Envío
            </p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-store-ink">
              {formatCup(order.deliveryTax)}
            </p>
          </div>
          <div className="rounded-xl bg-[#FFD400]/70 px-2 py-1 text-right ring-1 ring-inset ring-amber-300">
            <p className="text-[8px] font-bold uppercase tracking-wide text-slate-800">
              Cobrar
            </p>
            <p className="text-sm font-bold leading-tight tabular-nums text-slate-900">
              {formatCup(order.total ?? order.productPrice)}
            </p>
          </div>
        </div>
        {discount > 0 ? (
          <p className="mt-1.5 text-[9px] font-medium text-store-gain">
            Descuento aplicado: −{formatCup(discount)}
            {Number(order.discountPercent) > 0
              ? ` (${order.discountPercent}%)`
              : ''}
          </p>
        ) : null}
      </div>

      {order.note ? (
        <p className="mx-3 mt-2 rounded-2xl border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] leading-snug text-amber-900">
          <span className="font-semibold">Nota del cliente:</span> {order.note}
        </p>
      ) : null}

      {isDelivered ? (
        <div className="mx-3 mb-3 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
          <div>
            <p className="text-[8px] font-semibold uppercase tracking-wide text-emerald-700">
              Entregado
            </p>
            <p className="text-[11px] font-semibold text-emerald-900">
              {order.deliveredAt
                ? formatDateTime(order.deliveredAt)
                : 'Sin fecha'}
            </p>
          </div>
          <Badge
            variant={order.messengerPaid ? 'success-light' : 'warning-light'}
          >
            {order.messengerPaid ? 'Pagado' : 'Por cobrar'}
          </Badge>
        </div>
      ) : (
        <div className="p-3 pt-3">
          <button
            type="button"
            onClick={() => onDeliver?.(order)}
            disabled={isDelivering || (!onDeliver && !preview)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-store-gain text-sm font-semibold text-white shadow-sm transition hover:bg-store-gain/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <TbCircleCheck size={20} aria-hidden="true" />
            {isDelivering ? 'Marcando como entregada…' : 'Marcar como entregada'}
          </button>
        </div>
      )}
    </article>
  );
}

function HistoryRow({ order }) {
  return (
    <article className="flex items-center gap-3 rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-store-gain ring-1 ring-inset ring-emerald-200">
        <TbCheck size={21} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-store-ink">
              {order.clientName || 'Cliente'}
            </p>
            <p className="mt-0.5 truncate text-[9px] text-store-ink-faint">
              {order.code} · {deliveryZoneLabel(order.deliveryZone)}
            </p>
          </div>
          <p className="shrink-0 text-sm font-bold tabular-nums text-store-gain">
            {formatCup(order.messengerFee)}
          </p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <p className="inline-flex items-center gap-1 text-[10px] text-store-ink-muted">
            <TbCalendarMonth size={12} aria-hidden="true" />
            {order.deliveredAt
              ? formatDateTime(order.deliveredAt)
              : 'Sin fecha'}
          </p>
          <Badge
            variant={order.messengerPaid ? 'success-light' : 'warning-light'}
            className="!px-1.5 !py-0 !text-[9px]"
          >
            {order.messengerPaid ? 'Pagado' : 'Por cobrar'}
          </Badge>
        </div>
      </div>
    </article>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton light className="h-44 w-full rounded-3xl" />
      <div className="flex gap-2">
        <Skeleton light className="h-9 w-28 rounded-full" />
        <Skeleton light className="h-9 w-28 rounded-full" />
        <Skeleton light className="h-9 w-24 rounded-full" />
      </div>
      {Array.from({ length: 2 }).map((_, index) => (
        <Skeleton key={index} light className="h-80 w-full rounded-3xl" />
      ))}
    </div>
  );
}

export default function MessengerOrdersBoard({
  orders = [],
  loading = false,
  error = null,
  onRetry,
  onRefresh,
  refreshing = false,
  onDeliver,
  deliveringId = null,
  preview = false,
}) {
  const [filter, setFilter] = useState('active');
  const sorted = useMemo(() => sortOrdersForMessenger(orders), [orders]);
  const activeOrders = useMemo(
    () =>
      sorted.filter((order) =>
        ['Confirmada', 'En camino'].includes(order.status),
      ),
    [sorted],
  );
  const deliveredOrders = useMemo(
    () =>
      sorted
        .filter((order) => order.status === 'Entregada')
        .sort((left, right) => {
          const leftTime = new Date(left.deliveredAt || 0).getTime() || 0;
          const rightTime = new Date(right.deliveredAt || 0).getTime() || 0;
          return rightTime - leftTime;
        }),
    [sorted],
  );
  const summary = useMemo(() => summarizeMessengerOrders(orders), [orders]);

  if (loading) return <BoardSkeleton />;

  if (error) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-8 text-center">
        <TbPackage size={36} className="mx-auto text-rose-400" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-rose-800">
          No se pudieron cargar tus pedidos
        </p>
        <p className="mt-1 text-[11px] text-rose-700">
          Revisa tu conexión e inténtalo de nuevo.
        </p>
        {onRetry ? (
          <Button
            size="sm"
            variant="secondary-light"
            onClick={onRetry}
            loading={refreshing}
            className="mt-4"
          >
            <TbRefresh size={16} aria-hidden="true" /> Reintentar
          </Button>
        ) : null}
      </div>
    );
  }

  const filters = [
    {
      value: 'active',
      label: 'En camino',
      count: activeOrders.length,
      icon: TbTruckDelivery,
    },
    {
      value: 'delivered',
      label: 'Entregadas',
      count: deliveredOrders.length,
      icon: TbCheck,
    },
    {
      value: 'all',
      label: 'Todos',
      count: orders.length,
      icon: TbPackage,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFD400] via-amber-300 to-orange-400 p-4 text-slate-900 shadow-store-card">
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/35 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-orange-500/20 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-700">
              Ganancia acumulada
            </p>
            <p className="mt-1 text-3xl font-extrabold leading-none tabular-nums text-slate-900">
              {formatCup(summary.totalEarned)}
            </p>
            <p className="mt-2 text-[11px] font-medium text-slate-800">
              {formatNumber(summary.deliveredCount)}{' '}
              {summary.deliveredCount === 1
                ? 'entrega realizada'
                : 'entregas realizadas'}
              {summary.activeCount > 0
                ? ` · ${formatNumber(summary.activeCount)} en camino`
                : ''}
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-slate-900 shadow-sm ring-1 ring-inset ring-white/60">
            <TbCash size={26} aria-hidden="true" />
          </span>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            icon={TbClock}
            label="Hoy"
            value={formatCup(summary.todayEarned)}
            hint="Entregas de hoy"
          />
          <StatTile
            icon={TbCalendarMonth}
            label="Este mes"
            value={formatCup(summary.monthEarned)}
            hint="Entregas del mes"
          />
          <StatTile
            icon={TbTruckDelivery}
            label="Por cobrar"
            value={formatCup(summary.pendingPayment)}
            hint="Pendiente de pago"
            tone="text-orange-700"
          />
          <StatTile
            icon={TbCheck}
            label="Pagado"
            value={formatCup(summary.paid)}
            hint="Ya recibido"
            tone="text-store-gain"
          />
        </div>

        {summary.activeEstimated > 0 ? (
          <p className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/10 px-2.5 py-1 text-[10px] font-semibold text-slate-800">
            <TbTruckDelivery size={13} aria-hidden="true" />
            En curso: {formatCup(summary.activeEstimated)} estimado
          </p>
        ) : null}
      </section>

      {preview ? (
        <div className="flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2 text-[10px] leading-snug text-violet-800">
          <TbPackage size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Vista de ejemplo.</strong> Estos
            pedidos y ganancias son datos de prueba para revisar el diseño.
          </span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div className="scrollbar-none -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 pb-1">
          {filters.map(({ value, label, count, icon: Icon }) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-[0.98]',
                  active
                    ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                    : 'border-store-line bg-store-surface text-store-ink-soft',
                )}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[9px] font-bold tabular-nums',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-store-soft text-store-ink-muted',
                  )}
                >
                  {formatNumber(count)}
                </span>
              </button>
            );
          })}
        </div>

        {!preview && onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Actualizar pedidos"
            title="Actualizar pedidos"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-store-line bg-store-surface text-store-ink-soft transition hover:bg-store-soft disabled:cursor-wait disabled:opacity-50"
          >
            <TbRefresh
              size={17}
              className={refreshing ? 'animate-spin' : undefined}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      {(filter === 'active' || filter === 'all') && (
        <section className="space-y-2.5">
          {activeOrders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-store-line bg-store-surface/70 px-4 py-10 text-center">
              <TbTruckDelivery
                size={40}
                className="mx-auto text-store-ink-faint"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-semibold text-store-ink">
                No tienes pedidos en camino
              </p>
              <p className="mt-1 text-[11px] text-store-ink-muted">
                Cuando el administrador te asigne un pedido aparecerá aquí.
              </p>
              {deliveredOrders.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setFilter('delivered')}
                  className="mt-3 text-[11px] font-semibold text-brand-700 underline underline-offset-2"
                >
                  Ver historial de entregas
                </button>
              ) : null}
            </div>
          ) : (
            activeOrders.map((order) => (
              <OrderCard
                key={order.id || order.code}
                order={order}
                onDeliver={onDeliver}
                deliveringId={deliveringId}
                preview={preview}
              />
            ))
          )}
        </section>
      )}

      {(filter === 'delivered' || filter === 'all') && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-store-ink">
              Historial de entregas
            </h2>
            <span className="text-[10px] text-store-ink-faint">
              {formatNumber(deliveredOrders.length)} entregas
            </span>
          </div>

          {deliveredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/70 px-4 py-6 text-center text-[11px] text-store-ink-muted">
              Todavía no tienes entregas registradas.
            </div>
          ) : (
            <div className="space-y-2">
              {deliveredOrders.map((order) => (
                <HistoryRow key={order.id || order.code} order={order} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
