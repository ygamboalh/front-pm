import { useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCheck,
  TbPackage,
  TbTruckDelivery,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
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
import { formatCup, formatDate, formatNumber } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { resolveStoreImage } from '@/features/tienda-online/api';
import { useOrders, useUpdateOrderStatus } from '../hooks';

const COLUMNS = 7;
const FILTERS = [
  'Pendiente',
  'Reservado',
  'Confirmada',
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
  const message = `Hola ${order.clientName || ''}, soy de Primera Mano. Recibimos tu solicitud "${order.productName}" (${order.code}) por ${formatCup(order.productPrice)}${discount}. Dirección de entrega: ${order.deliveryAddress || 'por confirmar'}. ¿Confirmamos la compra y coordinamos la entrega?`;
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

export default function OrdersPage() {
  const [status, setStatus] = useState('Pendiente');
  const [pendingAction, setPendingAction] = useState(null);
  const ordersQuery = useOrders({ status });
  const updateStatus = useUpdateOrderStatus();

  const orders = ordersQuery.data ?? [];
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

  const confirmOrder = async (order) => {
    try {
      await updateStatus.mutateAsync({
        documentId: order.id,
        status: 'Confirmada',
      });
      toast.success('Pedido confirmado');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo confirmar el pedido'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Pedidos"
        description="Solicitudes de compra creadas desde la tienda online."
        actions={
          <Badge variant="brand">
            {formatNumber(orders.length)} en esta vista
          </Badge>
        }
      />

      <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((value) => (
          <button
            key={value || 'all'}
            type="button"
            onClick={() => setStatus(value)}
            className={
              status === value
                ? 'shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
                : 'shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink'
            }
          >
            {value || 'Todos'}
          </button>
        ))}
      </div>

      <Card>
        <Table className="[&_th]:px-3 [&_td]:px-3">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Pedido</TableHeaderCell>
              <TableHeaderCell>Producto</TableHeaderCell>
              <TableHeaderCell>Cliente</TableHeaderCell>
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
              {orders.length === 0 ? (
                <TableEmpty
                  colSpan={COLUMNS}
                  icon={TbPackage}
                  title={
                    status
                      ? `No hay pedidos en estado ${status}`
                      : 'Todavía no hay pedidos'
                  }
                  description="Cuando un cliente compre desde la tienda online, aparecerá aquí."
                />
              ) : (
                orders.map((order) => {
                  const image = resolveStoreImage(order.image);
                  const wa = whatsappHref(order);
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
                            <p className="text-[10px] text-ink-muted">
                              {order.productCategory || 'Sin categoría'}
                            </p>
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

                      <TableCell
                        align="right"
                        className="whitespace-nowrap font-semibold tabular-nums !text-price"
                      >
                        {order.status === 'Reservado' &&
                        !(Number(order.productPrice) > 0) ? (
                          <span className="text-ink-soft">Por determinar</span>
                        ) : (
                          formatCup(order.productPrice)
                        )}
                        {Number(order.discountPercent) > 0 ? (
                          <p className="text-[10px] font-medium tabular-nums text-gain">
                            -{formatCup(order.discountAmount)} (
                            {order.discountPercent}%)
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
                        {Number(order.pointsEarned) > 0 ? (
                          <p className="mt-0.5 text-[10px] font-medium text-gain">
                            +{formatNumber(order.pointsEarned)} pts
                          </p>
                        ) : null}
                      </TableCell>

                      <TableCell align="right">
                        <div className="flex justify-end gap-0.5">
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

                          {!closed && order.status !== 'Reservado' ? (
                            <ActionIcon
                              label="Marcar entregado"
                              onClick={() =>
                                setPendingAction({ order, status: 'Entregada' })
                              }
                              tone="success"
                              disabled={updating}
                            >
                              <TbTruckDelivery size={17} />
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
    </div>
  );
}
