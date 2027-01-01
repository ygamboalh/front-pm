import { useEffect, useMemo, useState } from 'react';
import {
  TbArrowLeft,
  TbBrandWhatsapp,
  TbCheck,
  TbCircleCheck,
  TbClipboardList,
  TbExternalLink,
  TbPackage,
  TbPlus,
  TbSettings,
  TbShoppingBag,
  TbShoppingCart,
  TbTag,
  TbTrash,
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
import { cn } from '@/shared/lib/cn';
import { formatCup, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { useCashMovements } from '@/features/caja/hooks';
import { summarizeCash } from '@/features/caja/api';
import { fetchDashboardOverview } from '@/features/dashboard/api';
import OrderProgress from '@/features/orders/components/OrderProgress';
import OrderAssignmentModal from '@/features/orders/components/OrderAssignmentModal';
import ManualOrderModal from '@/features/orders/components/ManualOrderModal';
import {
  useAcceptGestorSale,
  useAdminGestorSales,
} from '@/features/gestor-sales/hooks';
import GestorSaleAcceptModal from '@/features/gestor-sales/components/GestorSaleAcceptModal';
import {
  useAssignOrderMessenger,
  useDeleteOrder,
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

function HeroStat({ icon: Icon, label, value, hint, tone = 'text-white' }) {
  return (
    <div className="rounded-2xl bg-white/15 px-2.5 py-2 shadow-sm ring-1 ring-inset ring-white/25 backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        <Icon size={14} aria-hidden="true" className="text-sky-50/90" />
        <p className="text-[8px] font-semibold uppercase tracking-wide text-sky-50/80">
          {label}
        </p>
      </div>
      <p className={cn('mt-1 text-base font-bold leading-none tabular-nums', tone)}>
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[9px] leading-tight text-sky-50/75">{hint}</p>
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
        className="inline-flex h-9 items-center gap-1 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-3 text-[10px] font-semibold text-white shadow-sm transition active:scale-[0.98]"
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
  onDelete,
  updating,
  deleting = false,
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
  const barClass = isPending
    ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400'
    : isOnTheWay
      ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600'
      : 'bg-gradient-to-r from-sky-400 to-blue-600';

  return (
    <article
      className={cn(
        'overflow-hidden rounded-3xl border bg-store-surface shadow-store-card',
        isPending
          ? 'border-amber-200'
          : isOnTheWay
            ? 'border-orange-300'
            : 'border-sky-200',
      )}
    >
      <div className={cn('h-1.5 w-full', barClass)} />

      <div className="p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate font-mono text-[10px] font-semibold text-store-ink-faint">
          {order.code}
        </p>
        <Badge variant={ORDER_STATUS_VARIANTS[order.status] || 'neutral-light'}>
          {order.status}
        </Badge>
      </div>

      <OrderProgress status={order.status} className="mt-3" />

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

      <div className="mt-2 flex items-end justify-between gap-2 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-1.5">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wide text-amber-700">
            Total
          </p>
          <p className="text-sm font-bold tabular-nums text-slate-900">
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

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-2xl border border-sky-100 bg-sky-50/70 p-2.5 text-[10px]">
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
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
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
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-3 text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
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
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-[11px] font-semibold text-white transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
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
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-700"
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
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-[11px] font-semibold text-white shadow-sm"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" />
              WhatsApp cliente
            </a>
          ) : null}
        </div>

        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            disabled={updating || deleting}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-[11px] font-semibold text-rose-700 transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
          >
            <TbTrash size={15} aria-hidden="true" />
            {deleting ? 'Eliminando...' : 'Eliminar pedido'}
          </button>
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
  const pendingSalesQuery = useAdminGestorSales({ status: 'Pendiente' });
  const acceptedSalesQuery = useAdminGestorSales({ status: 'Aceptada' });
  const pendingGestorSales = pendingSalesQuery.data?.sales ?? [];
  const acceptedGestorSales = acceptedSalesQuery.data?.sales ?? [];
  const gestorSalesLoading =
    pendingSalesQuery.isLoading || acceptedSalesQuery.isLoading;
  const acceptGestorSale = useAcceptGestorSale();
  const updateStatus = useUpdateOrderStatus();
  const messengersQuery = useMessengers();
  const messengers = messengersQuery.data ?? [];
  const assignOrder = useAssignOrderMessenger();
  const deleteOrder = useDeleteOrder();
  const [confirmDeliverOrder, setConfirmDeliverOrder] = useState(null);
  const [acceptGestorSaleTarget, setAcceptGestorSaleTarget] = useState(null);
  const [assignmentOrder, setAssignmentOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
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

  const acceptGestorSaleRequest = async (sale, payload = {}) => {
    try {
      await acceptGestorSale.mutateAsync({
        documentId: sale.documentId || sale.id,
        ...payload,
      });
      toast.success(
        payload.messengerDocumentId
          ? 'Solicitud aceptada. Pedido de entrega asignado al mensajero.'
          : 'Solicitud aceptada. El gestor fue notificado y el producto queda reservado.',
      );
      setAcceptGestorSaleTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo aceptar la solicitud'),
      );
    }
  };

  const handleAcceptGestorSale = async (sale) => {
    if (sale.requiresDelivery) {
      setAcceptGestorSaleTarget(sale);
      return;
    }
    await acceptGestorSaleRequest(sale);
  };

  const handleConfirmAcceptWithDelivery = async (payload) => {
    if (!acceptGestorSaleTarget) return;
    await acceptGestorSaleRequest(acceptGestorSaleTarget, payload);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteOrder.mutateAsync(deleteTarget.id);
      toast.success('Pedido eliminado');
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar el pedido'));
    }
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
        id: 'nuevo-pedido',
        label: 'Nuevo pedido',
        description: 'Pedido manual o por WhatsApp',
        icon: TbPlus,
      },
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
      {
        id: 'solicitudes-venta',
        label: 'Solicitudes de venta',
        description:
          pendingGestorSales.length > 0
            ? `${pendingGestorSales.length} pendiente${
                pendingGestorSales.length === 1 ? '' : 's'
              }`
            : 'Sin pendientes',
        icon: TbClipboardList,
      },
    ],
    [pendingGestorSales.length],
  );

  return (
    <>
      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 p-4 text-white shadow-store-card">
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-indigo-900/30 blur-2xl"
          />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-sky-100/90">
                Administración · Panel móvil
              </p>
              <p className="mt-1 text-3xl font-extrabold leading-none tabular-nums text-white">
                {loading ? '—' : formatCup(cash.balance)}
              </p>
              <p className="mt-2 text-[11px] font-medium text-sky-100">
                Saldo en Caja · {formatNumber(counts.pending)} pedido
                {counts.pending === 1 ? '' : 's'} pendiente
                {counts.pending === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white ring-1 ring-inset ring-white/25">
                <TbSettings size={12} aria-hidden="true" /> Admin
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-white shadow-sm ring-1 ring-inset ring-white/30">
                <TbShoppingBag size={24} aria-hidden="true" />
              </span>
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <HeroStat
              icon={TbShoppingCart}
              label="Ventas de hoy"
              value={loading ? '—' : formatCup(today.amount)}
              hint={
                loading ? 'Cargando…' : `${formatNumber(today.count)} ventas`
              }
            />
            <HeroStat
              icon={TbCheck}
              label="Ganancia del mes"
              value={loading ? '—' : formatCup(month.gain)}
              hint={
                loading ? 'Cargando…' : `${formatNumber(month.count)} ventas`
              }
            />
            <HeroStat
              icon={TbPackage}
              label="En tienda"
              value={loading ? '—' : formatNumber(counts.stock)}
              hint={
                loading
                  ? 'Cargando…'
                  : `${formatCup(metrics.storeCost)} · ${formatShare(storeShare)}`
              }
            />
            <HeroStat
              icon={TbTag}
              label="Comprados"
              value={loading ? '—' : formatNumber(counts.purchased)}
              hint={
                loading
                  ? 'Cargando…'
                  : `${formatCup(metrics.purchasedCost)} · ${formatShare(purchasedShare)}`
              }
            />
          </div>

          <p className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/15 px-2.5 py-1 text-[10px] font-semibold text-white">
            <TbCheck size={13} aria-hidden="true" />
            Fondo total: {loading ? '—' : formatCup(totalFund)}
          </p>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TbCircleCheck size={18} aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold text-store-ink">
              Acciones rápidas
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map(({ id, label, description, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() =>
                  id === 'nuevo-pedido'
                    ? setManualOrderOpen(true)
                    : id === 'solicitudes-venta'
                      ? window.location.assign('/solicitudes-venta')
                      : onOpen(id)
                }
                className={cn(
                  'rounded-3xl border p-3 text-left text-white shadow-store-card transition active:scale-[0.99]',
                  id === 'vender'
                    ? 'border-emerald-300 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600'
                    : id === 'nuevo-pedido'
                      ? 'border-sky-300 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700'
                      : id === 'solicitudes-venta'
                        ? 'border-violet-300 bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-700'
                        : 'border-orange-300 bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400',
                )}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-inset ring-white/30">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <p className="mt-2 text-xs font-semibold leading-tight">{label}</p>
                <p className="mt-0.5 text-[10px] leading-tight text-white/80">
                  {description}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <TbTruckDelivery size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-store-ink">
                  Pedidos en curso
                </h2>
                <p className="text-[10px] text-store-ink-muted">
                  Aprobar, asignar, entregar o eliminar
                </p>
              </div>
            </div>
            <Badge
              variant={activeOrders.length > 0 ? 'warning-light' : 'neutral'}
            >
              {formatNumber(activeOrders.length)}
            </Badge>
          </div>

          {ordersQuery.isLoading ? (
            <div className="rounded-3xl border border-store-line bg-store-surface p-4 text-[11px] text-store-ink-muted">
              Cargando pedidos…
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-store-line bg-store-surface/70 px-4 py-6 text-center">
              <TbTruckDelivery
                size={36}
                className="mx-auto text-store-ink-faint"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-semibold text-store-ink">
                No hay pedidos en curso
              </p>
              <p className="mt-1 text-[11px] text-store-ink-muted">
                Cuando un cliente haga un pedido aparecerá aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeOrders.map((order) => (
                <ActiveOrderCard
                  key={order.id}
                  order={order}
                  messengerPhone={messengerPhone}
                  updating={
                    updateStatus.isPending &&
                    updateStatus.variables?.documentId === order.id
                  }
                  deleting={
                    deleteOrder.isPending && deleteOrder.variables === order.id
                  }
                  onApprove={() => approveOrder(order)}
                  onAssign={() => setAssignmentOrder(order)}
                  onRequestDeliver={() => setConfirmDeliverOrder(order)}
                  onDelete={() => setDeleteTarget(order)}
                />
              ))}
              <a
                href="/pedidos"
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-sky-200 bg-sky-50 py-2.5 text-[11px] font-semibold text-blue-700 shadow-sm"
              >
                <TbExternalLink size={14} aria-hidden="true" /> Ver todos los pedidos
              </a>
            </div>
          )}
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <TbClipboardList size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-store-ink">
                  Solicitudes de venta
                </h2>
                <p className="text-[10px] text-store-ink-muted">
                  Nuevas ventas de gestores por cerrar
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {acceptedGestorSales.length > 0 ? (
                <Badge variant="brand-light">
                  {formatNumber(acceptedGestorSales.length)} aceptada
                  {acceptedGestorSales.length === 1 ? '' : 's'}
                </Badge>
              ) : null}
              <Badge
                variant={
                  pendingGestorSales.length > 0 ? 'warning-light' : 'neutral'
                }
              >
                {formatNumber(pendingGestorSales.length)}
              </Badge>
            </div>
          </div>

          {gestorSalesLoading ? (
            <div className="rounded-3xl border border-store-line bg-store-surface p-4 text-[11px] text-store-ink-muted">
              Cargando solicitudes…
            </div>
          ) : pendingGestorSales.length === 0 &&
            acceptedGestorSales.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/50 px-4 py-5 text-center">
              <TbClipboardList
                size={32}
                className="mx-auto text-violet-300"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-semibold text-store-ink">
                No hay solicitudes pendientes
              </p>
              <p className="mt-1 text-[11px] text-store-ink-muted">
                Cuando un gestor solicite una venta desde la app aparecerá aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingGestorSales.slice(0, 3).map((sale) => {
                const price = Number(sale.estimatedPrice) || 0;
                const commission = Number(sale.estimatedCommission) || 0;
                const cost = Number(sale.productCost) || 0;
                const businessProfit = price - cost - commission;
                const accepting =
                  acceptGestorSale.isPending &&
                  acceptGestorSale.variables?.documentId === sale.documentId;
                return (
                  <article
                    key={sale.documentId || sale.id}
                    className="rounded-3xl border border-violet-200 bg-store-surface p-3 shadow-store-card"
                  >
                    <a
                      href="/solicitudes-venta"
                      className="flex items-center gap-3 transition active:scale-[0.99]"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-store-soft">
                        {sale.productImage ? (
                          <img
                            src={resolveStoreImage(sale.productImage)}
                            alt={sale.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                            <TbPackage size={22} aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-semibold text-store-ink">
                          {sale.productName}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-store-ink-muted">
                          {sale.gestorName || 'Gestor'}
                          {price > 0 ? ` · ${formatCup(price)}` : ''}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px]">
                          <span className="font-semibold text-store-gain">
                            Gestor {formatCup(commission)}
                          </span>
                          <span className="text-store-ink-faint">·</span>
                          <span className="font-semibold text-store-price">
                            Tú{' '}
                            {price > 0
                              ? formatCup(businessProfit)
                              : 'por definir'}
                          </span>
                        </div>
                      </div>
                      <TbExternalLink
                        size={15}
                        className="shrink-0 text-violet-600"
                        aria-hidden="true"
                      />
                    </a>
                    {sale.requiresDelivery ? (
                      <p className="mt-2 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[9px] leading-snug text-orange-900">
                        <strong>Cliente necesita mensajería</strong>
                        {sale.deliveryAddress
                          ? ` · ${sale.deliveryAddress}`
                          : ''}
                        {Number(sale.deliveryTax) > 0
                          ? ` · Envío ${formatCup(sale.deliveryTax)}`
                          : ''}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleAcceptGestorSale(sale)}
                      disabled={accepting}
                      className="mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-[11px] font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
                    >
                      <TbCheck size={15} aria-hidden="true" />
                      {accepting
                        ? 'Aceptando...'
                        : sale.requiresDelivery
                          ? 'Aceptar y asignar mensajero'
                          : 'Aceptar solicitud y reservar producto'}
                    </button>
                  </article>
                );
              })}
              {acceptedGestorSales.slice(0, 2).map((sale) => (
                <a
                  key={sale.documentId || sale.id}
                  href="/solicitudes-venta"
                  className="flex items-center gap-3 rounded-3xl border border-sky-200 bg-sky-50/70 p-3 shadow-store-card transition active:scale-[0.99]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
                    <TbCheck size={17} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-store-ink">
                      {sale.productName}
                    </span>
                    <span className="block truncate text-[10px] text-store-ink-muted">
                      {sale.gestorName || 'Gestor'} · Aceptada
                      {sale.productReservedByRequest
                        ? ' · producto reservado'
                        : ' · producto confirmado'}
                    </span>
                    {sale.requiresDelivery ? (
                      <span className="mt-0.5 block truncate text-[9px] font-semibold text-orange-700">
                        Envío · {sale.deliveryStatus || 'En camino'}
                        {sale.deliveryMessengerName
                          ? ` · ${sale.deliveryMessengerName}`
                          : ''}
                      </span>
                    ) : null}
                  </span>
                  <TbExternalLink
                    size={15}
                    className="shrink-0 text-sky-700"
                    aria-hidden="true"
                  />
                </a>
              ))}
              <a
                href="/solicitudes-venta"
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 py-2.5 text-[11px] font-semibold text-violet-700 shadow-sm"
              >
                <TbExternalLink size={14} aria-hidden="true" /> Ver todas las
                solicitudes (
                {formatNumber(
                  pendingGestorSales.length + acceptedGestorSales.length,
                )}
                )
              </a>
            </div>
          )}
        </section>

        <Card className="!rounded-3xl !border-sky-200 !bg-gradient-to-br !from-sky-50 !via-white !to-indigo-50 p-4 shadow-store-card">
          <div className="flex items-start gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
              <TbUsers size={19} aria-hidden="true" />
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
                className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteOrder.isPending) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Eliminar pedido"
        description={`Vas a eliminar el pedido ${deleteTarget?.code || ''} de forma permanente. Si tenía productos reservados, volverán a quedar disponibles.`}
        confirmLabel="Sí, eliminar"
        loading={deleteOrder.isPending}
      />

      <GestorSaleAcceptModal
        open={Boolean(acceptGestorSaleTarget)}
        sale={acceptGestorSaleTarget}
        messengers={messengers}
        loading={acceptGestorSale.isPending}
        onClose={() => {
          if (!acceptGestorSale.isPending) setAcceptGestorSaleTarget(null);
        }}
        onConfirm={handleConfirmAcceptWithDelivery}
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

      {manualOrderOpen ? (
        <ManualOrderModal
          open
          onClose={() => setManualOrderOpen(false)}
        />
      ) : null}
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
