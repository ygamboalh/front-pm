import { useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCash,
  TbCheck,
  TbCircleCheck,
  TbEye,
  TbPackage,
  TbPlus,
  TbTrash,
  TbTruckDelivery,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Modal from '@/shared/components/ui/Modal';
import Select from '@/shared/components/ui/Select';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableSkeleton,
} from '@/shared/components/ui/Table';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import {
  formatCup,
  formatDate,
  formatDateTime,
  formatNumber,
} from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { resolveStoreImage } from '@/features/tienda-online/api';
import { useConfiguration } from '@/features/configuracion/hooks';
import {
  useAssignOrderMessenger,
  useCloseOrderSale,
  useDeleteOrder,
  useMessengers,
  useOrders,
  useUpdateMessengerPayment,
  useUpdateOrderStatus,
} from '../hooks';
import { buildOrderItemRows } from '../itemRows';
import { buildMessengerWhatsAppLink } from '../messenger';
import OrderAssignmentModal from '../components/OrderAssignmentModal';
import ManualOrderModal from '../components/ManualOrderModal';

const COLUMNS = 10;
const DELIVERY_ZONE_LABELS = {
  local: 'Local',
  localFar: 'Local alejado',
  far: 'Fuera del municipio',
};
const FILTERS = [
  'Pendiente',
  'Reservado',
  'Confirmada',
  'En camino',
  'Entregada',
  'Cancelada',
  'Cancelada por el usuario',
  '',
];

function whatsappHref(order) {
  const digits = String(order.clientPhoneNumber || '').replace(/\D/g, '');
  if (!digits) return null;

  const discount =
    Number(order.discountPercent) > 0
      ? ` con ${order.discountLabel || 'descuento'} del ${order.discountPercent}%`
      : '';
  const message = `Hola ${order.clientName || ''}, soy de Primera Mano. Recibimos tu solicitud "${order.productName}" (${order.code}) por ${formatCup(order.total ?? order.productPrice)}${discount}. Dirección de entrega: ${order.deliveryAddress || 'por confirmar'}. ¿Confirmamos la compra y coordinamos la entrega?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function ActionIcon({ label, onClick, children, tone = 'default', disabled }) {
  const tones = {
    default: 'text-ink-faint hover:bg-surface-hover hover:text-ink-soft',
    success: 'text-gain hover:bg-gain/10',
    danger: 'text-danger hover:bg-danger/10',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`rounded-md p-1.5 transition disabled:cursor-wait disabled:opacity-50 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

function OrderDetailModal({
  order,
  onClose,
  onCloseSale,
  closingSale = false,
}) {
  if (!order) return null;

  const rows = buildOrderItemRows(order);
  const legacyImage = resolveStoreImage(order.image);
  const wa = whatsappHref(order);
  const salePending = order.status === 'Entregada' && !order.saleClosed;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Pedido ${order.code}`}
      description={`${order.status} · ${formatDateTime(order.createdAt)}`}
      size="lg"
      footer={
        <>
          {salePending ? (
            <Button
              onClick={onCloseSale}
              loading={closingSale}
              disabled={closingSale}
            >
              <TbCash size={18} aria-hidden="true" /> Dar venta
            </Button>
          ) : null}
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface-raised px-4 text-sm font-medium text-ink-soft transition hover:bg-surface-hover hover:text-ink"
            >
              <TbBrandWhatsapp size={18} aria-hidden="true" /> WhatsApp
            </a>
          ) : null}
          <Button onClick={onClose}>Cerrar</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={deliveredStatusVariant(order.status)}>
            {order.status}
          </Badge>
          {order.orderType === 'gestor_delivery' ? (
            <Badge variant="brand-light">Entrega gestor</Badge>
          ) : null}
          {order.status === 'Entregada' ? (
            <Badge variant={order.saleClosed ? 'success' : 'warning'}>
              {order.saleClosed ? 'Venta registrada' : 'Venta pendiente'}
            </Badge>
          ) : null}
          {Number(order.pointsEarned) > 0 ? (
            <span className="text-xs font-medium text-gain">
              +{formatNumber(order.pointsEarned)} puntos
            </span>
          ) : null}
        </div>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Cliente
            </p>
            <p className="mt-1 text-sm font-medium text-ink">
              {order.clientName || 'Cliente'}
            </p>
            <p className="text-xs text-ink-muted">
              {order.clientPhoneNumber || 'Sin teléfono'}
            </p>

            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Dirección de entrega
            </p>
            <p className="text-sm leading-snug text-ink">
              {order.deliveryAddress || 'Por confirmar'}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Fechas
            </p>
            <dl className="mt-1 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Solicitado</dt>
                <dd className="text-ink">{formatDateTime(order.createdAt)}</dd>
              </div>
              {order.reservationExpiresAt ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Reserva hasta</dt>
                  <dd className="text-ink">
                    {formatDateTime(order.reservationExpiresAt)}
                  </dd>
                </div>
              ) : null}
              {order.confirmedAt ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Confirmado</dt>
                  <dd className="text-ink">{formatDateTime(order.confirmedAt)}</dd>
                </div>
              ) : null}
              {order.deliveredAt ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Entregado</dt>
                  <dd className="text-ink">{formatDateTime(order.deliveredAt)}</dd>
                </div>
              ) : null}
              {order.cancelledAt ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Cancelado</dt>
                  <dd className="text-ink">{formatDateTime(order.cancelledAt)}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </section>

        <section>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            Productos
          </p>
          <div className="mt-2 space-y-2">
            {rows.length > 0 ? (
              rows.map((row) => (
                <div
                  key={row.key}
                  className="flex gap-3 rounded-xl border border-line bg-surface-raised/40 p-2.5"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                    {row.image ? (
                      <img
                        src={row.image}
                        alt={row.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-ink-faint">
                        <TbPackage size={24} aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-snug text-ink">
                        {row.name}
                      </p>
                      {row.agotado ? (
                        <Badge variant="danger">Agotado</Badge>
                      ) : (
                        <p className="shrink-0 text-sm font-semibold tabular-nums text-price">
                          {formatCup(row.lineTotal)}
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">
                      ×{formatNumber(row.quantity)} ·{' '}
                      {formatCup(row.unitPrice)} c/u
                      {row.category ? ` · ${row.category}` : ''}
                    </p>

                    {row.discountTotal > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="font-semibold text-gain">
                          Descuentos −{formatCup(row.discountTotal)}
                        </span>
                        {row.local > 0 ? (
                          <span className="text-ink-muted">
                            Local −{formatCup(row.local)}
                          </span>
                        ) : null}
                        {row.product > 0 ? (
                          <span className="text-ink-muted">
                            Producto −{formatCup(row.product)}
                            {row.productPercent > 0
                              ? ` (${row.productPercent}%)`
                              : ''}
                          </span>
                        ) : null}
                        {row.client > 0 ? (
                          <span className="text-ink-muted">
                            Cliente −{formatCup(row.client)}
                            {Number(order.discountPercent) > 0
                              ? ` (${order.discountPercent}%)`
                              : ''}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex gap-3 rounded-xl border border-line bg-surface-raised/40 p-2.5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {legacyImage ? (
                    <img
                      src={legacyImage}
                      alt={order.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-ink-faint">
                      <TbPackage size={24} aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {order.productName}
                  </p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-price">
                    {formatCup(order.productPrice)}
                  </p>
                  {Number(order.discountAmount) > 0 ? (
                    <p className="text-xs font-medium text-gain">
                      Descuento −{formatCup(order.discountAmount)}
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface-raised/40 p-3">
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Subtotal (precio local)</dt>
              <dd className="tabular-nums text-ink">
                {formatCup(order.basePrice || order.productPrice)}
              </dd>
            </div>
            {Number(order.discountAmount) > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Descuento total</dt>
                <dd className="font-medium tabular-nums text-gain">
                  −{formatCup(order.discountAmount)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Productos</dt>
              <dd className="tabular-nums text-ink">
                {formatCup(order.productPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">
                Envío
                {order.deliveryZone
                  ? ` (${
                      DELIVERY_ZONE_LABELS[order.deliveryZone] ||
                      order.deliveryZone
                    })`
                  : ''}
              </dt>
              <dd className="tabular-nums text-ink">
                {Number(order.deliveryTax) > 0
                  ? formatCup(order.deliveryTax)
                  : '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-2">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="text-base font-semibold tabular-nums text-price">
                {formatCup(order.total ?? order.productPrice)}
              </dd>
            </div>
          </dl>
        </section>

        {order.note ? (
          <p className="rounded-xl border border-line bg-surface-raised/40 p-3 text-xs leading-relaxed text-ink-muted">
            <span className="font-medium text-ink">Nota del cliente:</span>{' '}
            {order.note}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

export default function OrdersPage() {
  const [status, setStatus] = useState('Pendiente');
  const [messengerFilter, setMessengerFilter] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [detailOrder, setDetailOrder] = useState(null);
  const [assignmentOrder, setAssignmentOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saleTarget, setSaleTarget] = useState(null);
  const [salePendingOnly, setSalePendingOnly] = useState(false);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const ordersQuery = useOrders({
    status: salePendingOnly ? '' : status,
    messengerDocumentId: messengerFilter,
  });
  const updateStatus = useUpdateOrderStatus();
  const deleteOrder = useDeleteOrder();
  const closeSale = useCloseOrderSale();
  const configurationQuery = useConfiguration();
  const messengerPhone = configurationQuery.data?.messengerPhone || '';
  const messengersQuery = useMessengers();
  const messengers = messengersQuery.data ?? [];
  const assignOrder = useAssignOrderMessenger();
  const updatePayment = useUpdateMessengerPayment();

  const orders = ordersQuery.data ?? [];
  const visibleOrders = salePendingOnly
    ? orders.filter(
        (order) => order.status === 'Entregada' && !order.saleClosed,
      )
    : orders;
  const actionDialogOpen = Boolean(pendingAction);

  const confirmAction = async () => {
    if (!pendingAction) return;

    try {
      await updateStatus.mutateAsync({
        documentId: pendingAction.order.id,
        status: pendingAction.status,
      });
      toast.success(
        pendingAction.status === 'Cancelada'
          ? 'Pedido cancelado y producto liberado'
          : 'Pedido entregado y venta registrada',
      );
      setPendingAction(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el pedido'));
    }
  };

  const updateOrder = async (order, status, successMessage) => {
    try {
      await updateStatus.mutateAsync({
        documentId: order.id,
        status,
      });
      toast.success(successMessage);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el pedido'));
    }
  };

  const confirmOrder = (order) =>
    updateOrder(order, 'Confirmada', 'Pedido confirmado');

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

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteOrder.mutateAsync(deleteTarget.id);
      toast.success(
        deleteTarget.status === 'Entregada' && deleteTarget.saleClosed
          ? 'Pedido eliminado y venta revertida'
          : 'Pedido eliminado',
      );
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar el pedido'));
    }
  };

  const confirmCloseSale = async () => {
    if (!saleTarget) return;

    try {
      await closeSale.mutateAsync(saleTarget.id);
      toast.success('Venta registrada, producto vendido e ingreso en Caja');
      setSaleTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo registrar la venta del pedido'),
      );
    }
  };

  const togglePayment = async (order) => {
    try {
      await updatePayment.mutateAsync({
        documentId: order.id,
        paid: !order.messengerPaid,
      });
      toast.success(
        order.messengerPaid
          ? 'Pago marcado como pendiente'
          : 'Pago al mensajero registrado',
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el pago'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Pedidos"
        description="Solicitudes de compra creadas desde la tienda online."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              {formatNumber(visibleOrders.length)} en esta vista
            </Badge>
            <Button size="sm" onClick={() => setManualOrderOpen(true)}>
              <TbPlus size={20} aria-hidden="true" /> Nuevo pedido
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="scrollbar-none flex flex-1 gap-2 overflow-x-auto pb-1">
          {FILTERS.map((value) => (
            <button
              key={value || 'all'}
              type="button"
              onClick={() => {
                setSalePendingOnly(false);
                setStatus(value);
              }}
              className={
                !salePendingOnly && status === value
                  ? 'shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
                  : 'shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink'
              }
            >
              {value || 'Todos'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSalePendingOnly(true)}
            className={
              salePendingOnly
                ? 'shrink-0 rounded-full bg-price px-3 py-1.5 text-[11px] font-semibold text-white'
                : 'shrink-0 rounded-full border border-price/40 bg-price/10 px-3 py-1.5 text-[11px] font-semibold text-price transition hover:bg-price/20'
            }
          >
            Venta pendiente
          </button>
        </div>

        <div className="w-full sm:w-64">
          <Select
            aria-label="Filtrar pedidos por mensajero"
            options={[
              { value: '', label: 'Todos los mensajeros' },
              ...messengers.map((messenger) => ({
                value: messenger.documentId,
                label: `${messenger.name}${
                  messenger.phone ? ` · ${messenger.phone}` : ''
                }`,
              })),
            ]}
            value={messengerFilter}
            onChange={(event) => setMessengerFilter(event.target.value)}
          />
        </div>
      </div>

      <Card>
        <Table className="[&_th]:px-3 [&_td]:px-3">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Pedido</TableHeaderCell>
              <TableHeaderCell>Producto</TableHeaderCell>
              <TableHeaderCell>Cliente</TableHeaderCell>
              <TableHeaderCell>Mensajero</TableHeaderCell>
              <TableHeaderCell align="right">Tarifa</TableHeaderCell>
              <TableHeaderCell>Pago</TableHeaderCell>
              <TableHeaderCell align="right">Precio</TableHeaderCell>
              <TableHeaderCell>Fecha</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell align="right">Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>

          {ordersQuery.isLoading ? (
            <TableSkeleton rows={5} columns={COLUMNS} />
          ) : (
            <TableBody>
              {visibleOrders.length === 0 ? (
                <TableEmpty
                  colSpan={COLUMNS}
                  icon={TbPackage}
                  title={
                    salePendingOnly
                      ? 'No hay entregas con venta pendiente'
                      : status
                        ? `No hay pedidos en estado ${status}`
                        : 'Todavía no hay pedidos'
                  }
                  description={
                    salePendingOnly
                      ? 'Cuando un mensajero marque una entrega, el pedido aparecerá aquí para darle venta.'
                      : 'Cuando un cliente compre desde la tienda online, aparecerá aquí.'
                  }
                />
              ) : (
                visibleOrders.map((order) => {
                  const image = resolveStoreImage(order.image);
                  const wa = whatsappHref(order);
                  const messengerHref = ['Confirmada', 'En camino'].includes(
                    order.status,
                  )
                    ? buildMessengerWhatsAppLink(
                        order,
                        order.messengerPhone || messengerPhone,
                      )
                    : null;
                  const closed = [
                    'Entregada',
                    'Cancelada',
                    'Cancelada por el usuario',
                  ].includes(order.status);
                  const updating =
                    updateStatus.isPending &&
                    updateStatus.variables?.documentId === order.id;

                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <p className="whitespace-nowrap font-mono text-[11px] font-semibold text-ink">
                          {order.code}
                        </p>
                        <p className="text-[10px] text-ink-faint">
                          {order.status === 'Pendiente' &&
                          order.reservationExpiresAt
                            ? `Reserva hasta ${formatDate(order.reservationExpiresAt)}`
                            : order.status}
                        </p>
                        {order.orderType === 'gestor_delivery' ? (
                          <Badge
                            variant="brand-light"
                            className="mt-1 !px-1.5 !py-0 !text-[9px]"
                          >
                            Entrega gestor
                          </Badge>
                        ) : null}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {image ? (
                            <img
                              src={image}
                              alt={order.productName}
                              className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-line"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-raised text-ink-faint">
                              <TbPackage size={22} aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-xs font-medium text-ink">
                              {order.productName}
                            </p>
                            {Array.isArray(order.items) &&
                            order.items.length > 0 ? (
                              <ul className="mt-0.5 space-y-0.5">
                                {order.items.slice(0, 3).map((item, index) => (
                                  <li
                                    key={`${item.productDocumentId || index}`}
                                    className="max-w-[220px] truncate text-[10px] text-ink-muted"
                                  >
                                    {item.productName} × {item.quantity}
                                    {item.agotado ? ' · Agotado' : ''}
                                  </li>
                                ))}
                                {order.items.length > 3 ? (
                                  <li className="text-[10px] text-ink-faint">
                                    +{order.items.length - 3} más
                                  </li>
                                ) : null}
                              </ul>
                            ) : (
                              <p className="text-[10px] text-ink-muted">
                                {order.productCategory || 'Sin categoría'}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <p className="whitespace-nowrap text-xs font-medium text-ink">
                          {order.clientName || 'Cliente'}
                        </p>
                        <p className="whitespace-nowrap text-[10px] text-ink-muted">
                          {order.clientPhoneNumber || 'Sin teléfono'}
                        </p>
                        {order.deliveryAddress ? (
                          <p className="max-w-[220px] text-[10px] leading-snug text-ink-faint">
                            <span className="font-medium text-ink-muted">Dirección:</span>{' '}
                            {order.deliveryAddress}
                          </p>
                        ) : null}
                      </TableCell>

                      <TableCell>
                        {order.messengerDocumentId ? (
                          <>
                            <p className="whitespace-nowrap text-xs font-medium text-ink">
                              {order.messengerName || 'Mensajero'}
                            </p>
                            <p className="whitespace-nowrap text-[10px] text-ink-muted">
                              {order.messengerPhone || 'Sin teléfono'}
                            </p>
                          </>
                        ) : (
                          <span className="text-[10px] text-ink-faint">
                            Sin asignar
                          </span>
                        )}
                      </TableCell>

                      <TableCell
                        align="right"
                        className="whitespace-nowrap text-xs font-semibold tabular-nums text-price"
                      >
                        {order.messengerDocumentId ? (
                          formatCup(order.messengerFee)
                        ) : (
                          <span className="font-normal text-ink-faint">—</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {order.status === 'Entregada' &&
                        order.messengerDocumentId ? (
                          <button
                            type="button"
                            onClick={() => togglePayment(order)}
                            disabled={
                              updatePayment.isPending &&
                              updatePayment.variables?.documentId === order.id
                            }
                            title="Cambiar estado de pago"
                            className="disabled:cursor-wait disabled:opacity-60"
                          >
                            <Badge
                              variant={
                                order.messengerPaid ? 'success' : 'warning'
                              }
                              className="!px-1.5 !py-0 !text-[9px]"
                            >
                              {order.messengerPaid ? 'Pagado' : 'Por cobrar'}
                            </Badge>
                          </button>
                        ) : (
                          <span className="text-[10px] text-ink-faint">—</span>
                        )}
                      </TableCell>

                      <TableCell
                        align="right"
                        className="whitespace-nowrap font-semibold tabular-nums !text-price"
                      >
                        {order.status === 'Reservado' &&
                        !(Number(order.productPrice) > 0) ? (
                          <span className="text-ink-soft">Por determinar</span>
                        ) : (
                          formatCup(order.total ?? order.productPrice)
                        )}
                        {Number(order.deliveryTax) > 0 ? (
                          <p className="text-[9px] font-medium text-ink-faint">
                            Envío {formatCup(order.deliveryTax)}
                          </p>
                        ) : null}
                        {Number(order.discountAmount) > 0 ? (
                          <p className="text-[10px] font-medium tabular-nums text-gain">
                            -{formatCup(order.discountAmount)}
                            {Number(order.discountPercent) > 0
                              ? ` (${order.discountPercent}%)`
                              : ''}
                          </p>
                        ) : null}
                        {Number(order.discountPercent) > 0 ? (
                          <p className="text-[9px] text-ink-faint">
                            {order.discountLabel || 'Descuento'}
                          </p>
                        ) : null}
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-xs text-ink-muted">
                        {order.createdAt ? formatDate(order.createdAt) : '—'}
                      </TableCell>

                      <TableCell>
                        <Badge variant={deliveredStatusVariant(order.status)}>
                          {order.status}
                        </Badge>
                        {order.status === 'Entregada' ? (
                          <p
                            className={`mt-1 text-[9px] font-semibold ${
                              order.saleClosed ? 'text-gain' : 'text-price'
                            }`}
                          >
                            {order.saleClosed
                              ? 'Venta registrada'
                              : 'Venta pendiente'}
                          </p>
                        ) : null}
                        {Number(order.pointsEarned) > 0 ? (
                          <p className="mt-0.5 text-[10px] font-medium text-gain">
                            +{formatNumber(order.pointsEarned)} pts
                          </p>
                        ) : null}
                      </TableCell>

                      <TableCell align="right">
                        <div className="flex items-center justify-end gap-0.5">
                          <ActionIcon
                            label="Ver detalles del pedido"
                            onClick={() => setDetailOrder(order)}
                          >
                            <TbEye size={17} />
                          </ActionIcon>

                          {wa ? (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Contactar a ${order.clientName} por WhatsApp`}
                              title="Contactar por WhatsApp"
                              className="rounded-md p-1.5 text-store-gain transition hover:bg-gain/10"
                            >
                              <TbBrandWhatsapp size={17} />
                            </a>
                          ) : null}

                          {messengerHref ? (
                            <a
                              href={messengerHref}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Enviar datos del pedido al mensajero por WhatsApp"
                              title="Enviar al mensajero por WhatsApp"
                              className="rounded-md p-1.5 text-brand-300 transition hover:bg-brand-500/10"
                            >
                              <TbBrandWhatsapp size={17} />
                            </a>
                          ) : null}

                          {order.status === 'Pendiente' ||
                          (order.status === 'Reservado' &&
                            Number(order.productPrice) > 0) ? (
                            <ActionIcon
                              label="Confirmar pedido"
                              onClick={() => confirmOrder(order)}
                              tone="success"
                              disabled={updating}
                            >
                              <TbCheck size={17} />
                            </ActionIcon>
                          ) : null}

                          {['Confirmada', 'En camino'].includes(order.status) ? (
                            <ActionIcon
                              label={
                                order.messengerDocumentId
                                  ? 'Reasignar mensajero'
                                  : 'Asignar mensajero'
                              }
                              onClick={() => setAssignmentOrder(order)}
                              tone="success"
                              disabled={updating}
                            >
                              <TbTruckDelivery size={17} />
                            </ActionIcon>
                          ) : null}

                          {order.status === 'En camino' ? (
                            <ActionIcon
                              label="Marcar entregado"
                              onClick={() =>
                                setPendingAction({ order, status: 'Entregada' })
                              }
                              tone="success"
                              disabled={updating}
                            >
                              <TbCircleCheck size={17} />
                            </ActionIcon>
                          ) : null}

                          {!closed ? (
                            <ActionIcon
                              label="Cancelar pedido"
                              onClick={() =>
                                setPendingAction({ order, status: 'Cancelada' })
                              }
                              tone="danger"
                              disabled={updating}
                            >
                              <TbX size={17} />
                            </ActionIcon>
                          ) : null}

                          {order.status === 'Entregada' && !order.saleClosed ? (
                            <button
                              type="button"
                              onClick={() => setSaleTarget(order)}
                              disabled={
                                closeSale.isPending &&
                                closeSale.variables === order.id
                              }
                              title="Registrar venta del pedido"
                              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-gain/10 px-2 text-[10px] font-semibold text-gain transition hover:bg-gain/20 disabled:cursor-wait disabled:opacity-60"
                            >
                              <TbCash size={15} aria-hidden="true" /> Dar venta
                            </button>
                          ) : null}

                          <ActionIcon
                            label="Eliminar pedido"
                            onClick={() => setDeleteTarget(order)}
                            tone="danger"
                            disabled={
                              updating ||
                              (deleteOrder.isPending &&
                                deleteOrder.variables === order.id)
                            }
                          >
                            <TbTrash size={17} />
                          </ActionIcon>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          )}
        </Table>
      </Card>

      <ConfirmDialog
        open={actionDialogOpen}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmAction}
        title={
          pendingAction?.status === 'Cancelada'
            ? 'Cancelar pedido'
            : 'Entregar pedido'
        }
        description={
          pendingAction?.status === 'Cancelada'
            ? `Vas a cancelar el pedido ${pendingAction?.order.code}. El producto volverá a estar disponible en la tienda.`
            : `Vas a marcar como entregado el pedido ${pendingAction?.order.code}. Se registrará la venta del producto y el ingreso en Caja.`
        }
        confirmLabel={
          pendingAction?.status === 'Cancelada'
            ? 'Sí, cancelar'
            : 'Sí, entregar'
        }
        loading={updateStatus.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteOrder.isPending) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Eliminar pedido"
        description={
          deleteTarget?.status === 'Entregada' && deleteTarget?.saleClosed
            ? `Vas a eliminar el pedido ${deleteTarget.code}. Se revertirán la venta, el ingreso en Caja, los puntos del cliente y el estado de los productos.`
            : `Vas a eliminar el pedido ${deleteTarget?.code || ''} de forma permanente. Si tenía productos reservados, volverán a quedar disponibles.`
        }
        confirmLabel="Sí, eliminar"
        loading={deleteOrder.isPending}
      />

      <ConfirmDialog
        open={Boolean(saleTarget)}
        onClose={() => {
          if (!closeSale.isPending) setSaleTarget(null);
        }}
        onConfirm={confirmCloseSale}
        title="Dar venta al pedido"
        description={`Vas a registrar la venta del pedido ${saleTarget?.code || ''}. Se marcarán los productos como vendidos, se ingresará el cobro en Caja y se aplicarán los puntos del cliente.`}
        confirmLabel="Sí, dar venta"
        variant="primary"
        loading={closeSale.isPending}
      />

      <OrderDetailModal
        order={detailOrder}
        onClose={() => setDetailOrder(null)}
        onCloseSale={() => {
          if (!detailOrder) return;
          setSaleTarget(detailOrder);
          setDetailOrder(null);
        }}
        closingSale={
          closeSale.isPending &&
          Boolean(detailOrder) &&
          closeSale.variables === detailOrder.id
        }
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
          onCreated={(created) => {
            if (created?.status && FILTERS.includes(created.status)) {
              setStatus(created.status);
            }
          }}
        />
      ) : null}
    </div>
  );
}
