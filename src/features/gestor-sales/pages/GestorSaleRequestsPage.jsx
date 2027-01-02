import { useEffect, useId, useMemo, useState } from 'react';
import {
  TbCash,
  TbCheck,
  TbClock,
  TbPackage,
  TbPercentage,
  TbPlus,
  TbRefresh,
  TbTrash,
  TbUser,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Textarea from '@/shared/components/ui/Textarea';
import Modal from '@/shared/components/ui/Modal';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { useGestorClients } from '@/features/clientes/hooks';
import ClientAssociationFields from '@/features/orders/components/ClientAssociationFields';
import { useMessengers } from '@/features/orders/hooks';
import { resolveStoreImage } from '@/features/tienda-online/api';
import GestorSaleAcceptModal from '../components/GestorSaleAcceptModal';
import GestorSaleManualCreateModal from '../components/GestorSaleManualCreateModal';
import {
  useAcceptGestorSale,
  useAdminGestorSales,
  useCloseGestorSale,
  useDeleteGestorSale,
  useGestorSaleSettings,
  useRejectGestorSale,
} from '../hooks';

const STATUS_FILTERS = [
  { value: 'Pendiente', label: 'Pendientes' },
  { value: 'Aceptada', label: 'Aceptadas' },
  { value: 'Cerrada', label: 'Cerradas' },
  { value: 'Rechazada', label: 'Rechazadas' },
  { value: 'Cancelada', label: 'Canceladas' },
  { value: '', label: 'Todas' },
];

const STATUS_VARIANTS = {
  Pendiente: 'warning',
  Aceptada: 'brand',
  Cerrada: 'success',
  Rechazada: 'danger',
  Cancelada: 'neutral',
};

const PAYMENT_VARIANTS = {
  'Por pagar': 'warning',
  Solicitada: 'brand',
  Pagada: 'success',
};

function CloseSaleModal({
  sale,
  defaultPercent,
  loading,
  onClose,
  onSubmit,
}) {
  const formId = useId();
  const clientsQuery = useGestorClients(Boolean(sale));
  const settingsQuery = useGestorSaleSettings(Boolean(sale));
  const clients = useMemo(
    () => clientsQuery.data ?? [],
    [clientsQuery.data],
  );
  const [finalSalePrice, setFinalSalePrice] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('5');
  const [confirmedCommission, setConfirmedCommission] = useState(false);
  const [clientForm, setClientForm] = useState({
    clientDocumentId: '',
    clientName: '',
    clientPhone: '',
  });
  const [requiresDelivery, setRequiresDelivery] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('local');
  const [deliveryTax, setDeliveryTax] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sale) return;
    setFinalSalePrice(
      String(Number(sale.estimatedPrice) || Number(sale.finalSalePrice) || ''),
    );
    setCommissionPercent(
      String(
        Number(sale.estimatedCommissionPercent) ||
          Number(defaultPercent) ||
          5,
      ),
    );
    setConfirmedCommission(false);
    setClientForm({
      clientDocumentId: sale.clientDocumentId || '',
      clientName: sale.clientName || '',
      clientPhone: sale.clientPhone || '',
    });
    setRequiresDelivery(Boolean(sale.requiresDelivery));
    setDeliveryAddress(sale.deliveryAddress || '');
    setDeliveryZone(sale.deliveryZone || 'local');
    setDeliveryTax(String(Number(sale.deliveryTax) || 0));
    setError('');
  }, [sale, defaultPercent]);

  if (!sale) return null;

  const price = Math.max(0, Math.round(Number(finalSalePrice) || 0));
  const percent = Math.min(100, Math.max(0, Number(commissionPercent) || 0));
  const commission = Math.round((price * percent) / 100);
  const cost = Number(sale.productCost) || 0;
  const netBusiness = price - cost - commission;
  const phoneDigits = String(clientForm.clientPhone || '').replace(/\D/g, '');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (price <= 0) {
      setError('Escribe un precio final de venta válido');
      return;
    }
    if (
      clientForm.clientName.trim().length < 2 &&
      phoneDigits.length < 6
    ) {
      setError('Escribe el nombre o teléfono del cliente');
      return;
    }
    if (!confirmedCommission) {
      setError('Confirma el porcentaje de comisión para esta venta');
      return;
    }
    if (requiresDelivery && deliveryAddress.trim().length < 5) {
      setError('Escribe una dirección de entrega válida');
      return;
    }
    const feeNumber = Number(deliveryTax);
    if (requiresDelivery && (!Number.isFinite(feeNumber) || feeNumber < 0)) {
      setError('Escribe un costo de envío válido');
      return;
    }
    setError('');
    await onSubmit({
      finalSalePrice: price,
      commissionPercent: percent,
      confirmedCommission: true,
      clientDocumentId: clientForm.clientDocumentId,
      clientName: clientForm.clientName.trim(),
      clientPhone: clientForm.clientPhone.trim(),
      requiresDelivery,
      deliveryAddress: requiresDelivery ? deliveryAddress.trim() : '',
      deliveryZone: requiresDelivery ? deliveryZone : '',
      deliveryTax: requiresDelivery ? Math.round(feeNumber) || 0 : 0,
    });
  };

  const zoneFee = (zone) => {
    const data = settingsQuery.data ?? {};
    if (zone === 'localFar') return Number(data.localFarDeliveryTax) || 0;
    if (zone === 'far') return Number(data.farDeliveryTax) || 0;
    return Number(data.localDeliveryTax) || 0;
  };

  return (
    <Modal
      open
      onClose={loading ? undefined : onClose}
      title="Cerrar venta de gestor"
      description={`${sale.productName} · ${sale.gestorName || 'Gestor'}`}
      size="md"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbCheck size={18} aria-hidden="true" /> Cerrar venta
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div className="rounded-xl border border-line bg-canvas/40 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">Costo del producto</span>
            <span className="font-semibold tabular-nums text-ink">
              {formatCup(cost)}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">Precio de referencia</span>
            <span className="font-semibold tabular-nums text-price">
              {formatCup(sale.estimatedPrice)}
            </span>
          </div>
          {sale.saleMode === 'con_producto' ? (
            <p className="mt-2 text-[10px] text-ink-faint">
              El gestor tiene el producto o la unidad está reservada para esta
              solicitud.
            </p>
          ) : null}
        </div>

        <Input
          label="Precio final de venta ($)"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          prefix="$"
          tone="price"
          hint="Solo el administrador define el precio final."
          value={finalSalePrice}
          error={error && price <= 0 ? error : undefined}
          onChange={(event) => {
            setFinalSalePrice(event.target.value);
            setError('');
          }}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Comisión del gestor (%)"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.1"
            suffix="%"
            tone="percent"
            hint={`Por defecto ${defaultPercent} %. Confirmado por venta.`}
            value={commissionPercent}
            onChange={(event) => {
              setCommissionPercent(event.target.value);
              setConfirmedCommission(false);
              setError('');
            }}
          />
          <div className="rounded-xl border border-gain/25 bg-gain/10 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              Comisión gestor
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-gain">
              {formatCup(commission)}
            </p>
            <p className="text-[10px] text-ink-muted">
              Neto negocio aprox. {formatCup(netBusiness)}
            </p>
          </div>
        </div>

        <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-snug text-amber-900">
          <input
            type="checkbox"
            checked={confirmedCommission}
            onChange={(event) => {
              setConfirmedCommission(event.target.checked);
              setError('');
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-600"
          />
          <span>
            Confirmo que para esta venta la comisión del gestor será{' '}
            <strong>{percent}%</strong> sobre el precio final (
            {formatCup(commission)}).
          </span>
        </label>

        <div className="space-y-2 rounded-xl border border-line bg-canvas/30 p-3">
          <label className="flex cursor-pointer items-start gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={requiresDelivery}
              onChange={(event) => {
                const checked = event.target.checked;
                setRequiresDelivery(checked);
                if (checked && !(Number(deliveryTax) > 0)) {
                  setDeliveryTax(String(zoneFee(deliveryZone)));
                }
                setError('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
            />
            <span>
              <strong className="block font-semibold">
                Entrega con mensajero
              </strong>
              <span className="mt-0.5 block text-[10px] text-ink-muted">
                Al cerrar la venta se creará un pedido de entrega en Pedidos
                para asignar mensajero.
              </span>
            </span>
          </label>
          {requiresDelivery ? (
            <div className="space-y-2.5 border-t border-line/70 pt-2.5">
              <Textarea
                label="Dirección de entrega"
                rows={2}
                placeholder="Calle, número, referencias..."
                value={deliveryAddress}
                onChange={(event) => {
                  setDeliveryAddress(event.target.value);
                  setError('');
                }}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Select
                  label="Zona"
                  options={[
                    {
                      value: 'local',
                      label: `Local (${formatCup(zoneFee('local'))})`,
                    },
                    {
                      value: 'localFar',
                      label: `Local alejado (${formatCup(
                        zoneFee('localFar'),
                      )})`,
                    },
                    {
                      value: 'far',
                      label: `Fuera (${formatCup(zoneFee('far'))})`,
                    },
                  ]}
                  value={deliveryZone}
                  onChange={(event) => {
                    const zone = event.target.value;
                    setDeliveryZone(zone);
                    setDeliveryTax(String(zoneFee(zone)));
                  }}
                />
                <Input
                  label="Costo de envío ($)"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  prefix="$"
                  value={deliveryTax}
                  onChange={(event) => {
                    setDeliveryTax(event.target.value);
                    setError('');
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-2 rounded-xl border border-line bg-canvas/30 p-3">
          <p className="text-xs font-semibold text-ink">Cliente</p>
          <ClientAssociationFields
            clients={clients}
            value={clientForm}
            onChange={(patch) => {
              setClientForm((current) => ({ ...current, ...patch }));
              setError('');
            }}
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}

function SaleRequestCard({
  sale,
  onAccept,
  onCloseSale,
  onReject,
  onDelete,
  updating,
}) {
  const isPending = sale.status === 'Pendiente';
  const isAccepted = sale.status === 'Aceptada';
  const isClosed = sale.status === 'Cerrada';
  const canProcess = isPending || isAccepted;
  const deleteBlocked =
    isClosed && ['Solicitada', 'Pagada'].includes(sale.paymentStatus);
  const price = isClosed
    ? Number(sale.finalSalePrice) || 0
    : Number(sale.estimatedPrice) || 0;
  const commission = isClosed
    ? Number(sale.commissionAmount) || 0
    : Number(sale.estimatedCommission) || 0;
  const cost = Number(sale.productCost) || 0;
  const businessProfit = price - cost - commission;
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-canvas">
          {sale.productImage ? (
            <img
              src={resolveStoreImage(sale.productImage)}
              alt={sale.productName}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-ink-faint">
              <TbPackage size={24} aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-mono text-[10px] font-semibold text-ink-faint">
                {sale.saleCode}
              </p>
              <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-ink">
                {sale.productName}
              </p>
              <p className="mt-0.5 text-[10px] text-ink-muted">
                {sale.productCategory || 'Sin categoría'}
                {sale.productCondition ? ` · ${sale.productCondition}` : ''}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
              <Badge variant={STATUS_VARIANTS[sale.status] || 'neutral'}>
                {sale.status}
              </Badge>
              {sale.status === 'Cerrada' && sale.paymentStatus ? (
                <Badge variant={PAYMENT_VARIANTS[sale.paymentStatus] || 'neutral'}>
                  {sale.paymentStatus}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <TbUser size={13} aria-hidden="true" />
              <strong className="font-medium text-ink">
                {sale.gestorName || 'Gestor'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <TbClock size={13} aria-hidden="true" />
              {sale.requestedAt ? formatDateTime(sale.requestedAt) : '—'}
            </span>
            <span className="inline-flex items-center gap-1">
              {sale.saleMode === 'con_producto'
                ? 'Con producto'
                : sale.productStatus === 'coming'
                  ? 'Preventa / Próximamente'
                  : 'Sin producto'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-canvas/40 px-2.5 py-2">
              <p className="text-[9px] font-medium uppercase tracking-wide text-ink-faint">
                {isClosed ? 'Precio final' : 'Precio ref.'}
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-price">
                {price > 0 ? formatCup(price) : 'Por definir'}
              </p>
              <p className="text-[9px] text-ink-faint">
                Costo {formatCup(cost)}
              </p>
            </div>
            <div className="rounded-xl border border-gain/25 bg-gain/10 px-2.5 py-2">
              <p className="text-[9px] font-medium uppercase tracking-wide text-ink-faint">
                {isClosed ? 'Comisión final' : 'Comisión est.'}
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-gain">
                {formatCup(commission)}
              </p>
              <p className="text-[9px] text-ink-faint">
                {(isClosed
                  ? sale.commissionPercent
                  : sale.estimatedCommissionPercent) || 0}
                % · gestor
              </p>
            </div>
            <div className="rounded-xl border border-price/25 bg-price/10 px-2.5 py-2">
              <p className="text-[9px] font-medium uppercase tracking-wide text-ink-faint">
                {isClosed ? 'Tu ganancia' : 'Tu ganancia est.'}
              </p>
              <p
                className={`mt-0.5 text-sm font-semibold tabular-nums ${
                  businessProfit >= 0 ? 'text-price' : 'text-danger'
                }`}
              >
                {price > 0 ? formatCup(businessProfit) : 'Por definir'}
              </p>
              <p className="text-[9px] text-ink-faint">
                Precio − costo − comisión
              </p>
            </div>
          </div>

          {isAccepted ? (
            <p className="mt-2 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-2 text-[10px] leading-snug text-sky-800">
              Solicitud aceptada
              {sale.acceptedAt ? ` · ${formatDateTime(sale.acceptedAt)}` : ''}
              {sale.productReservedByRequest
                ? ' · Producto reservado para el gestor.'
                : ' · Producto confirmado para la venta.'}
            </p>
          ) : null}
          {isClosed && sale.closedAt ? (
            <p className="mt-2 text-[10px] text-ink-faint">
              Cerrada: {formatDateTime(sale.closedAt)}
            </p>
          ) : null}

          {sale.requiresDelivery ? (
            <div className="mt-2 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-2 text-[10px] leading-snug text-orange-900">
              <p>
                <strong>Entrega con mensajero</strong>
                {sale.deliveryStatus ? ` · ${sale.deliveryStatus}` : ''}
                {sale.deliveryAddress ? ` · ${sale.deliveryAddress}` : ''}
                {Number(sale.deliveryTax) > 0
                  ? ` · Envío ${formatCup(sale.deliveryTax)}`
                  : ''}
              </p>
              {sale.deliveryMessengerName ? (
                <p className="mt-1 font-medium text-orange-800">
                  Mensajero: {sale.deliveryMessengerName}
                  {sale.deliveryMessengerPhone
                    ? ` · ${sale.deliveryMessengerPhone}`
                    : ''}
                  {Number(sale.deliveryMessengerFee) > 0
                    ? ` · Tarifa ${formatCup(sale.deliveryMessengerFee)}`
                    : ''}
                </p>
              ) : null}
            </div>
          ) : null}
          {sale.clientName || sale.clientPhone ? (
            <p className="mt-2 text-[11px] text-ink-muted">
              Cliente:{' '}
              <span className="font-medium text-ink">
                {sale.clientName || 'Cliente'}
              </span>
              {sale.clientPhone ? ` · ${sale.clientPhone}` : ''}
            </p>
          ) : null}
          {sale.note ? (
            <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-2 text-[10px] leading-snug text-amber-900 ring-1 ring-inset ring-amber-200">
              Nota: {sale.note}
            </p>
          ) : null}
          {sale.status === 'Rechazada' && sale.rejectionReason ? (
            <p className="mt-2 text-[10px] text-danger">
              Motivo: {sale.rejectionReason}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            {isPending ? (
              <Button size="sm" onClick={onAccept} disabled={updating}>
                <TbCheck size={16} aria-hidden="true" /> Aceptar solicitud
              </Button>
            ) : null}
            {canProcess ? (
              <>
                <Button
                  size="sm"
                  variant={isAccepted ? undefined : 'secondary'}
                  onClick={onCloseSale}
                  disabled={updating}
                >
                  <TbCash size={16} aria-hidden="true" /> Cerrar venta
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={onReject}
                  disabled={updating}
                >
                  <TbX size={16} aria-hidden="true" /> Rechazar
                </Button>
              </>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              onClick={onDelete}
              disabled={updating || deleteBlocked}
              title={
                deleteBlocked
                  ? 'No se puede eliminar una venta con pago solicitado o pagado'
                  : 'Eliminar solicitud'
              }
            >
              <TbTrash size={16} aria-hidden="true" /> Eliminar
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function GestorSaleRequestsPage() {
  const [statusFilter, setStatusFilter] = useState('Pendiente');
  const [manualOpen, setManualOpen] = useState(false);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [closeTarget, setCloseTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const salesQuery = useAdminGestorSales({ status: statusFilter });
  const messengersQuery = useMessengers();
  const messengers = messengersQuery.data ?? [];
  const acceptSale = useAcceptGestorSale();
  const closeSale = useCloseGestorSale();
  const rejectSale = useRejectGestorSale();
  const deleteSale = useDeleteGestorSale();
  const sales = salesQuery.data?.sales ?? [];
  const defaultPercent = Number(salesQuery.data?.commissionPercent) || 5;

  const acceptSaleRequest = async (sale, payload = {}) => {
    try {
      await acceptSale.mutateAsync({
        documentId: sale.documentId || sale.id,
        ...payload,
      });
      toast.success(
        payload.messengerDocumentId
          ? 'Solicitud aceptada. Pedido de entrega creado y asignado al mensajero.'
          : 'Solicitud aceptada. El gestor fue notificado y el producto quedó reservado.',
      );
      setAcceptTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo aceptar la solicitud'),
      );
    }
  };

  const handleAccept = async (sale) => {
    if (sale.requiresDelivery) {
      setAcceptTarget(sale);
      return;
    }
    await acceptSaleRequest(sale);
  };

  const handleConfirmAcceptWithDelivery = async (payload) => {
    if (!acceptTarget) return;
    await acceptSaleRequest(acceptTarget, payload);
  };

  const handleClose = async (payload) => {
    if (!closeTarget) return;
    try {
      await closeSale.mutateAsync({
        documentId: closeTarget.documentId || closeTarget.id,
        ...payload,
      });
      toast.success('Venta cerrada, producto vendido e ingreso en Caja');
      setCloseTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo cerrar la venta'),
      );
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    try {
      await rejectSale.mutateAsync({
        documentId: rejectTarget.documentId || rejectTarget.id,
      });
      toast.success('Solicitud rechazada y producto liberado');
      setRejectTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo rechazar la solicitud'),
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const wasClosed = deleteTarget.status === 'Cerrada';
      await deleteSale.mutateAsync(
        deleteTarget.documentId || deleteTarget.id,
      );
      toast.success(
        wasClosed
          ? 'Venta eliminada, producto liberado e ingreso revertido'
          : 'Solicitud eliminada',
      );
      setDeleteTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo eliminar la solicitud'),
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Solicitudes de venta"
        description="Solicitudes creadas por los gestores desde la app. Aquí defines el precio final y cierras la venta."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">
              {formatNumber(sales.length)} en esta vista
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => salesQuery.refetch()}
              loading={salesQuery.isFetching}
            >
              <TbRefresh size={16} aria-hidden="true" /> Actualizar
            </Button>
            <Button size="sm" onClick={() => setManualOpen(true)}>
              <TbPlus size={16} aria-hidden="true" /> Nueva solicitud
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            onClick={() => setStatusFilter(filter.value)}
            className={
              statusFilter === filter.value
                ? 'rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
                : 'rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {salesQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : sales.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <TbPackage size={40} className="mx-auto text-ink-faint" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">
            No hay solicitudes en esta vista
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Cuando un gestor envíe una solicitud desde la app aparecerá aquí.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sales.map((sale) => (
            <SaleRequestCard
              key={sale.documentId || sale.id}
              sale={sale}
              updating={
                (acceptSale.isPending &&
                  acceptSale.variables?.documentId === sale.documentId) ||
                (closeSale.isPending &&
                  closeSale.variables?.documentId === sale.documentId) ||
                (rejectSale.isPending &&
                  rejectSale.variables?.documentId === sale.documentId) ||
                (deleteSale.isPending &&
                  deleteSale.variables === sale.documentId)
              }
              onAccept={() => handleAccept(sale)}
              onCloseSale={() => setCloseTarget(sale)}
              onReject={() => setRejectTarget(sale)}
              onDelete={() => setDeleteTarget(sale)}
            />
          ))}
        </div>
      )}

      <GestorSaleManualCreateModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onCreated={() => setStatusFilter('Pendiente')}
      />

      <GestorSaleAcceptModal
        open={Boolean(acceptTarget)}
        sale={acceptTarget}
        messengers={messengers}
        loading={acceptSale.isPending}
        onClose={() => {
          if (!acceptSale.isPending) setAcceptTarget(null);
        }}
        onConfirm={handleConfirmAcceptWithDelivery}
      />

      <CloseSaleModal
        sale={closeTarget}
        defaultPercent={defaultPercent}
        loading={closeSale.isPending}
        onClose={() => {
          if (!closeSale.isPending) setCloseTarget(null);
        }}
        onSubmit={handleClose}
      />

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!rejectSale.isPending) setRejectTarget(null);
        }}
        onConfirm={handleReject}
        title="Rechazar solicitud de venta"
        description={`Vas a rechazar la solicitud de "${rejectTarget?.productName || ''}" de ${rejectTarget?.gestorName || 'el gestor'}. Si el producto estaba reservado, volverá a estar disponible.`}
        confirmLabel="Sí, rechazar"
        loading={rejectSale.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteSale.isPending) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="Eliminar solicitud de venta"
        description={
          deleteTarget?.status === 'Cerrada'
            ? `Vas a eliminar la venta "${deleteTarget?.productName || ''}" de ${deleteTarget?.gestorName || 'el gestor'}. Se revertirá el ingreso en Caja y el producto volverá a estar disponible.`
            : `Vas a eliminar la solicitud "${deleteTarget?.productName || ''}" de ${deleteTarget?.gestorName || 'el gestor'} de forma permanente. Si tenía un producto reservado, se liberará.`
        }
        confirmLabel="Sí, eliminar"
        loading={deleteSale.isPending}
      />

      {closeSale.isError ? (
        <p className="text-xs font-medium text-danger">
          {getApiErrorMessage(closeSale.error, 'No se pudo cerrar la venta')}
        </p>
      ) : null}
    </div>
  );
}
