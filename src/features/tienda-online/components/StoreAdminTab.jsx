import { useEffect, useMemo, useState } from 'react';
import {
  TbArrowLeft,
  TbBrandWhatsapp,
  TbCheck,
  TbExternalLink,
  TbPackage,
  TbSettings,
  TbShoppingCart,
  TbTag,
  TbTruckDelivery,
  TbUsers,
} from 'react-icons/tb';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Card from '@/shared/components/ui/Card';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import { queryKeys } from '@/shared/api/queryKeys';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { useCashMovements } from '@/features/caja/hooks';
import { summarizeCash } from '@/features/caja/api';
import { fetchDashboardOverview } from '@/features/dashboard/api';
import OrderProgress from '@/features/orders/components/OrderProgress';
import OrderAssignmentModal from '@/features/orders/components/OrderAssignmentModal';
import {
  useAssignOrderMessenger,
  useMessengers,
  useOrders,
  useUpdateOrderStatus,
} from '@/features/orders/hooks';
import { buildOrderItemRows } from '@/features/orders/itemRows';
import { buildMessengerWhatsAppLink } from '@/features/orders/messenger';
import { useSalesSummary } from '@/features/productos/hooks';
import { resolveStoreImage } from '../api';
import StoreAdminSell from './StoreAdminSell';
import StoreAdminSettings from './StoreAdminSettings';

const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

const ACTIVE_ORDER_STATUSES = ['Pendiente', 'Confirmada', 'En camino'];
const ORDER_STATUS_VARIANTS = {
  Pendiente: 'warning-light',
  Confirmada: 'brand-light',
  'En camino': 'warning-light',
};

function formatShare(value) {
  return `${percentFormatter.format(Number(value) || 0)}%`;
}

function StatCard({ label, value, unit, hint, tone = 'text-store-ink' }) {
  return (
    <div className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-store-ink-faint">
        {label}
      </p>
      <p className={`mt-1 text-lg font-semibold leading-none tabular-nums ${tone}`}>
        {value}
        {unit ? (
          <span className="ml-1 text-[10px] font-medium text-store-ink-muted">
            {unit}
          </span>
        ) : null}
      </p>
      {hint ? (
        <p className="mt-1 text-[10px] leading-tight text-store-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function AdminSubheader({ title, onBack }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-8 items-center gap-1 rounded-full border border-store-line bg-store-surface px-2.5 text-[10px] font-semibold text-store-ink-soft"
      >
        <TbArrowLeft size={14} aria-hidden="true" /> Administrar
      </button>
      <h1 className="text-base font-semibold text-store-ink">{title}</h1>
    </div>
  );
}

function ActiveOrderCard({
  order,
  onApprove,
  onAssign,
  onRequestDeliver,
  updating,
  messengerPhone,
}) {
  const orderImage = resolveStoreImage(order.image);
  const rows = buildOrderItemRows(order);
  const waDigits = String(order.clientPhoneNumber || '').replace(/\D/g, '');
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hola ${order.clientName || ''}, soy de Primera Mano. Recibimos tu solicitud "${order.productName}" (${order.code}) por ${formatCup(order.total ?? order.productPrice)}. ¿Confirmamos la compra y coordinamos la entrega?`,
      )}`
    : null;
  const messengerHref = buildMessengerWhatsAppLink(
    order,
    order.messengerPhone || messengerPhone,
  );
  const hasDiscount = Number(order.discountAmount) > 0;
  const isPending = order.status === 'Pendiente';
  const isConfirmed = order.status === 'Confirmada';
  const isOnTheWay = order.status === 'En camino';
  const canAssign = isConfirmed || isOnTheWay;

  return (
    <article className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate font-mono text-[10px] font-semibold text-store-ink-faint">
          {order.code}
        </p>
        <Badge variant={ORDER_STATUS_VARIANTS[order.status] || 'neutral-light'}>
          {order.status}
        </Badge>
      </div>

      <OrderProgress status={order.status} />

      {rows.length > 0 ? (
        <div className="mt-2 space-y-1.5">
          {rows.map((row) => (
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
                    <TbPackage size={22} aria-hidden="true" />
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
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex items-start gap-2.5">
          {orderImage ? (
            <img
              src={orderImage}
              alt={order.productName}
              loading="lazy"
              className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-store-line"
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-store-soft text-store-ink-faint">
              <TbPackage size={24} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-xs font-semibold leading-snug text-store-ink">
              {order.productName}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <p className="text-sm font-semibold tabular-nums text-store-price">
                {formatCup(order.total ?? order.productPrice)}
              </p>
              {hasDiscount ? (
                <p className="text-[10px] font-medium tabular-nums text-store-gain">
                  −{formatCup(order.discountAmount)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      )}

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

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-store-soft p-2.5 text-[10px]">
        <div className="min-w-0">
          <dt className="text-store-ink-faint">Cliente</dt>
          <dd className="truncate font-medium text-store-ink">
            {order.clientName || 'Cliente'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-store-ink-faint">Teléfono</dt>
          <dd className="truncate font-medium text-store-ink">
            {order.clientPhoneNumber || '—'}
          </dd>
        </div>
        <div className="col-span-2 min-w-0">
          <dt className="text-store-ink-faint">Dirección de entrega</dt>
          <dd className="font-medium leading-snug text-store-ink">
            {order.deliveryAddress || 'Por confirmar'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-store-ink-faint">Solicitado</dt>
          <dd className="font-medium text-store-ink">
            {formatDateTime(order.createdAt)}
          </dd>
        </div>
        {order.status === 'Pendiente' && order.reservationExpiresAt ? (
          <div className="min-w-0">
            <dt className="text-store-ink-faint">Reserva hasta</dt>
            <dd className="font-medium text-store-ink">
              {formatDateTime(order.reservationExpiresAt)}
            </dd>
          </div>
        ) : null}
        {order.messengerDocumentId ? (
          <div className="col-span-2 rounded-xl bg-white/70 px-2 py-1.5 ring-1 ring-inset ring-store-line">
            <dt className="text-store-ink-faint">Mensajero asignado</dt>
            <dd className="flex flex-wrap items-center justify-between gap-1 font-medium text-store-ink">
              <span className="truncate">
                {order.messengerName || 'Mensajero'}
                {order.messengerPhone ? ` · ${order.messengerPhone}` : ''}
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-store-gain">
                Tarifa {formatCup(order.messengerFee)}
              </span>
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-2 space-y-2">
        {isPending ? (
          <button
            type="button"
            onClick={onApprove}
            disabled={updating}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-store-gain text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
          >
            <TbCheck size={15} aria-hidden="true" />
            {updating ? 'Aprobando…' : 'Aprobar pedido'}
          </button>
        ) : null}

        {canAssign ? (
          <button
            type="button"
            onClick={onAssign}
            disabled={updating}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-3 text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
          >
            <TbTruckDelivery size={16} aria-hidden="true" />
            {isOnTheWay ? 'Reasignar mensajero' : 'Asignar mensajero'}
          </button>
        ) : null}

        {isOnTheWay ? (
          <button
            type="button"
            onClick={onRequestDeliver}
            disabled={updating}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-store-gain text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
          >
            <TbCheck size={15} aria-hidden="true" />
            {updating ? 'Actualizando…' : 'Marcar entregada'}
          </button>
        ) : null}

        <div className="flex gap-2">
          {isOnTheWay ? (
            <a
              href={messengerHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`Enviar el pedido ${order.code} al mensajero por WhatsApp`}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-3 text-[11px] font-semibold text-store-gain"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" />
              Mensajero
            </a>
          ) : null}
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`Contactar a ${order.clientName || 'el cliente'} por WhatsApp`}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-3 text-[11px] font-semibold text-store-gain"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" />
              WhatsApp cliente
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AdminHome({ onOpen }) {
  const overviewQuery = useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: fetchDashboardOverview,
    staleTime: 30 * 1000,
  });
  const salesQuery = useSalesSummary();
  const cashQuery = useCashMovements();
  const ordersQuery = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const messengersQuery = useMessengers();
  const messengers = messengersQuery.data ?? [];
  const assignOrder = useAssignOrderMessenger();
  const [confirmDeliverOrder, setConfirmDeliverOrder] = useState(null);
  const [assignmentOrder, setAssignmentOrder] = useState(null);
  const activeOrders = useMemo(
    () =>
      (ordersQuery.data ?? []).filter((order) =>
        ACTIVE_ORDER_STATUSES.includes(order.status),
      ),
    [ordersQuery.data],
  );
  const messengerPhone =
    overviewQuery.data?.configuration?.messengerPhone ?? '';

  const updateOrder = async (order, status, successMessage) => {
    try {
      await updateStatus.mutateAsync({
        documentId: order.id,
        status,
      });
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el pedido'));
      return false;
    }
  };

  const approveOrder = (order) =>
    updateOrder(order, 'Confirmada', 'Pedido aprobado');

  const handleAssign = async ({ messengerDocumentId, messengerFee }) => {
    if (!assignmentOrder) return;

    try {
      await assignOrder.mutateAsync({
        documentId: assignmentOrder.id,
        messengerDocumentId,
        messengerFee,
      });
      toast.success(
        assignmentOrder.messengerDocumentId
          ? 'Mensajero reasignado'
          : 'Mensajero asignado y pedido en camino',
      );
      setAssignmentOrder(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo asignar el mensajero'));
    }
  };

  const confirmDeliver = async () => {
    if (!confirmDeliverOrder) return;

    const updated = await updateOrder(
      confirmDeliverOrder,
      'Entregada',
      'Pedido entregado y venta registrada',
    );
    if (updated) setConfirmDeliverOrder(null);
  };

  const counts = overviewQuery.data?.counts ?? {
    pending: 0,
    stock: 0,
    purchased: 0,
  };
  const today = salesQuery.data?.today ?? { count: 0, amount: 0, gain: 0 };
  const month = salesQuery.data?.month ?? { count: 0, amount: 0, gain: 0 };
  const cash = useMemo(
    () => summarizeCash(cashQuery.data ?? []),
    [cashQuery.data],
  );
  const metrics = overviewQuery.data?.metrics ?? {
    storeCost: 0,
    purchasedCost: 0,
    purchasedShipping: 0,
    encargosShipping: 0,
  };
  const totalShipping =
    (Number(metrics.encargosShipping) || 0) +
    (Number(metrics.purchasedShipping) || 0);
  const totalFund =
    (Number(metrics.storeCost) || 0) +
    (Number(metrics.purchasedCost) || 0) +
    (Number(cash.balance) || 0) -
    totalShipping;
  const storeShare =
    totalFund > 0 ? ((Number(metrics.storeCost) || 0) / totalFund) * 100 : 0;
  const purchasedShare =
    totalFund > 0 ? ((Number(metrics.purchasedCost) || 0) / totalFund) * 100 : 0;
  const loading =
    overviewQuery.isLoading || salesQuery.isLoading || cashQuery.isLoading;

  const quickActions = useMemo(
    () => [
      {
        id: 'vender',
        label: 'Vender producto',
        description: 'Registra una venta y su cliente',
        icon: TbShoppingCart,
        primary: true,
      },
      {
        id: 'configuracion',
        label: 'Configuración',
        description: 'Precios, mensajería y WhatsApp',
        icon: TbSettings,
      },
    ],
    [],
  );

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-store-ink-faint">
              Administración
            </p>
            <h1 className="mt-0.5 text-xl font-semibold text-store-ink">
              Panel móvil
            </h1>
            <p className="mt-0.5 text-[11px] text-store-ink-muted">
              Lo esencial del negocio desde el teléfono.
            </p>
          </div>
          <Badge variant="brand-light">Admin</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatCard
            label="Ventas de hoy"
            value={loading ? '—' : formatCup(today.amount)}
            hint={loading ? 'Cargando…' : `${formatNumber(today.count)} ventas`}
            tone="text-store-price"
          />
          <StatCard
            label="Ganancia del mes"
            value={loading ? '—' : formatCup(month.gain)}
            hint={loading ? 'Cargando…' : `${formatNumber(month.count)} ventas`}
            tone="text-store-gain"
          />
          <StatCard
            label="En tienda"
            value={loading ? '—' : formatNumber(counts.stock)}
            unit={loading ? undefined : 'productos'}
            hint={
              loading
                ? 'Cargando…'
                : `${formatCup(metrics.storeCost)} · ${formatShare(storeShare)} del fondo`
            }
          />
          <StatCard
            label="Productos comprados"
            value={loading ? '—' : formatNumber(counts.purchased)}
            unit={loading ? undefined : 'productos'}
            hint={
              loading
                ? 'Cargando…'
                : `${formatCup(metrics.purchasedCost)} · ${formatShare(purchasedShare)} del fondo`
            }
            tone="text-store-price"
          />
        </div>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-store-ink">
              Pedidos en curso
            </h2>
            <Badge
              variant={activeOrders.length > 0 ? 'warning-light' : 'neutral'}
            >
              {formatNumber(activeOrders.length)}
            </Badge>
          </div>

          {ordersQuery.isLoading ? (
            <div className="rounded-2xl border border-store-line bg-store-surface p-4 text-[11px] text-store-ink-muted">
              Cargando pedidos…
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-5 text-center text-[11px] text-store-ink-muted">
              No hay pedidos en curso.
            </div>
          ) : (
            <div className="space-y-2">
              {activeOrders.map((order) => (
                <ActiveOrderCard
                  key={order.id}
                  order={order}
                  messengerPhone={messengerPhone}
                  updating={
                    updateStatus.isPending &&
                    updateStatus.variables?.documentId === order.id
                  }
                  onApprove={() => approveOrder(order)}
                  onAssign={() => setAssignmentOrder(order)}
                  onRequestDeliver={() => setConfirmDeliverOrder(order)}
                />
              ))}
              <a
                href="/pedidos"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface py-2.5 text-[11px] font-semibold text-brand-700"
              >
                <TbExternalLink size={14} aria-hidden="true" /> Ver todos los pedidos
              </a>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-store-ink">Acciones rápidas</h2>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map(({ id, label, description, icon: Icon, primary }) => (
              <button
                key={id}
                type="button"
                onClick={() => onOpen(id)}
                className={`rounded-2xl border p-3 text-left shadow-store-card transition active:scale-[0.99] ${
                  primary
                    ? 'border-brand-700 bg-brand-700 text-white'
                    : 'border-store-line bg-store-surface text-store-ink'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    primary ? 'bg-white/15 text-white' : 'bg-store-soft text-brand-700'
                  }`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <p className="mt-2 text-xs font-semibold leading-tight">{label}</p>
                <p
                  className={`mt-0.5 text-[10px] leading-tight ${
                    primary ? 'text-white/75' : 'text-store-ink-faint'
                  }`}
                >
                  {description}
                </p>
              </button>
            ))}
          </div>
        </section>

        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href="/vista-mensajero"
            className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3 shadow-store-card transition active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <TbTruckDelivery size={21} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-violet-900">
                Vista mensajero
              </span>
              <span className="mt-0.5 block text-[10px] leading-tight text-violet-700">
                Datos de ejemplo
              </span>
            </span>
            <TbExternalLink size={15} className="shrink-0 text-violet-700" aria-hidden="true" />
          </a>
          <a
            href="/vista-gestor"
            className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 shadow-store-card transition active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <TbTag size={21} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-emerald-900">
                Vista gestor
              </span>
              <span className="mt-0.5 block text-[10px] leading-tight text-emerald-700">
                Datos de ejemplo
              </span>
            </span>
            <TbExternalLink size={15} className="shrink-0 text-emerald-700" aria-hidden="true" />
          </a>
        </div>

        <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-store-soft text-store-ink-muted">
              <TbUsers size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-store-ink">
                Encargos, compras, caja e informes
              </p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-store-ink-muted">
                Esas secciones siguen disponibles en el panel de escritorio por el
                momento.
              </p>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-700"
              >
                <TbExternalLink size={13} aria-hidden="true" /> Abrir panel completo
              </a>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(confirmDeliverOrder)}
        onClose={() => {
          if (!updateStatus.isPending) setConfirmDeliverOrder(null);
        }}
        onConfirm={confirmDeliver}
        title="Entregar pedido"
        description={`Vas a marcar como entregado el pedido ${confirmDeliverOrder?.code || ''}. Se registrará la venta del producto y el ingreso en Caja.`}
        confirmLabel="Sí, entregar"
        variant="primary"
        loading={updateStatus.isPending}
      />

      <OrderAssignmentModal
        open={Boolean(assignmentOrder)}
        order={assignmentOrder}
        messengers={messengers}
        loading={assignOrder.isPending}
        onClose={() => {
          if (!assignOrder.isPending) setAssignmentOrder(null);
        }}
        onAssign={handleAssign}
      />
    </>
  );
}

export default function StoreAdminTab() {
  const [view, setView] = useState('home');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  if (view === 'vender') {
    return (
      <div className="space-y-3">
        <AdminSubheader title="Vender" onBack={() => setView('home')} />
        <StoreAdminSell />
      </div>
    );
  }

  if (view === 'configuracion') {
    return (
      <div className="space-y-3">
        <AdminSubheader title="Configuración" onBack={() => setView('home')} />
        <StoreAdminSettings />
      </div>
    );
  }

  return <AdminHome onOpen={setView} />;
}
