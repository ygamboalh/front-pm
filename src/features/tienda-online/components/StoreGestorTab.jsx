import { useEffect, useMemo, useState } from 'react';
import {
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbClock,
  TbPackage,
  TbPlus,
  TbTag,
  TbUser,
  TbWallet,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import Modal from '@/shared/components/ui/Modal';
import Select from '@/shared/components/ui/Select';
import Textarea from '@/shared/components/ui/Textarea';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDateTime } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useGestorClients } from '@/features/clientes/hooks';
import {
  useMyGestorProducts,
  useReleaseGestorProduct,
  useReserveGestorProduct,
} from '@/features/orders/hooks';
import ClientAssociationFields from '@/features/orders/components/ClientAssociationFields';
import GestorBoard from '@/features/orders/components/GestorBoard';
import { resolveStoreImage } from '@/features/tienda-online/api';
import GestorSaleRequestModal from '@/features/gestor-sales/components/GestorSaleRequestModal';
import GestorProductPreviewModal from '@/features/gestor-sales/components/GestorProductPreviewModal';
import {
  useCancelGestorPaymentRequest,
  useCancelGestorSale,
  useCreateGestorPaymentRequest,
  useGestorSaleSettings,
  useMyGestorPayments,
  useMyGestorSales,
} from '@/features/gestor-sales/hooks';

const HOUR_OPTIONS = [
  { value: '24', label: '24 horas' },
  { value: '48', label: '48 horas' },
  { value: '72', label: '72 horas' },
];

const EMPTY_CLIENT = {
  clientDocumentId: '',
  clientName: '',
  clientPhone: '',
};

const SALE_STATUS_VARIANTS = {
  Pendiente: 'warning-light',
  Aceptada: 'brand-light',
  Cerrada: 'success-light',
  Rechazada: 'danger-light',
  Cancelada: 'neutral-light',
};

const PAYMENT_STATUS_VARIANTS = {
  'Por pagar': 'warning-light',
  Solicitada: 'brand-light',
  Pagada: 'success-light',
};

const MANUAL_STEPS = [
  'Elige un producto en Disponible, Próximamente o en tus productos asignados.',
  'Revisa el precio, tu comisión estimada y envía la solicitud de venta.',
  'El administrador confirma el precio final y cierra la venta.',
  'Cuando tengas comisiones disponibles, pulsa Solicitar pago.',
];

function SectionTitle({ icon: Icon, title, hint }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        <Icon size={17} aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-sm font-semibold text-store-ink">{title}</h2>
        {hint ? (
          <p className="text-[10px] text-store-ink-muted">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

function SaleRequestRow({ sale, onCancel }) {
  const isClosed = sale.status === 'Cerrada';
  const showEstimate =
    !isClosed &&
    sale.productStatus !== 'coming' &&
    Number(sale.estimatedPrice) > 0;

  return (
    <article className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <div className="flex items-start gap-2.5">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-store-soft">
          {sale.productImage ? (
            <img
              src={resolveStoreImage(sale.productImage)}
              alt={sale.productName}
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
            <div className="min-w-0">
              <p className="line-clamp-1 text-xs font-semibold text-store-ink">
                {sale.productName}
              </p>
              <p className="mt-0.5 text-[9px] text-store-ink-faint">
                {sale.saleCode}
                {sale.requestedAt
                  ? ` · ${formatDateTime(sale.requestedAt)}`
                  : ''}
              </p>
            </div>
            <Badge
              variant={SALE_STATUS_VARIANTS[sale.status] || 'neutral-light'}
              className="!shrink-0 !px-1.5 !py-0 !text-[9px]"
            >
              {sale.status}
            </Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-store-ink-muted">
            <span>
              {isClosed
                ? `Precio final ${formatCup(sale.finalSalePrice)}`
                : showEstimate
                  ? `Precio ref. ${formatCup(sale.estimatedPrice)}`
                  : 'Precio por determinar'}
            </span>
            <span className="font-semibold text-store-gain">
              {isClosed
                ? `Comisión ${formatCup(sale.commissionAmount)}`
                : showEstimate
                  ? `Comisión est. ${formatCup(sale.estimatedCommission)}`
                  : 'Comisión por determinar'}
            </span>
          </div>
          {isClosed ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge
                variant={
                  PAYMENT_STATUS_VARIANTS[sale.paymentStatus] || 'neutral-light'
                }
                className="!px-1.5 !py-0 !text-[9px]"
              >
                {sale.paymentStatus || 'Por pagar'}
              </Badge>
              <span className="text-[9px] text-store-ink-faint">
                Sin envío
              </span>
            </div>
          ) : null}
          {sale.status === 'Aceptada' ? (
            <p className="mt-1.5 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[10px] leading-snug text-sky-800">
              Solicitud aceptada por el administrador. El producto está
              reservado y seguro para tu venta.
            </p>
          ) : null}
          {sale.requiresDelivery ? (
            <p className="mt-1.5 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[10px] leading-snug text-orange-800">
              <strong>Con envío a domicilio</strong> ·{' '}
              {sale.deliveryStatus || 'Por asignar'}
              {sale.deliveryAddress ? ` · ${sale.deliveryAddress}` : ''}
            </p>
          ) : null}
          {sale.status === 'Pendiente' && onCancel ? (
            <button
              type="button"
              onClick={() => onCancel(sale)}
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 underline underline-offset-2"
            >
              <TbX size={12} aria-hidden="true" /> Cancelar solicitud
            </button>
          ) : null}
          {sale.status === 'Rechazada' && sale.rejectionReason ? (
            <p className="mt-1.5 text-[10px] text-rose-600">
              {sale.rejectionReason}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function StoreGestorTab() {
  const authUser = useAuthStore((state) => state.user);
  const productsQuery = useMyGestorProducts(true);
  const salesQuery = useMyGestorSales(true);
  const paymentsQuery = useMyGestorPayments(true);
  const settingsQuery = useGestorSaleSettings(true);
  const clientsQuery = useGestorClients(true);
  const reserveProduct = useReserveGestorProduct();
  const releaseProduct = useReleaseGestorProduct();
  const cancelSale = useCancelGestorSale();
  const createPaymentRequest = useCreateGestorPaymentRequest();
  const cancelPaymentRequest = useCancelGestorPaymentRequest();

  const [reserveTarget, setReserveTarget] = useState(null);
  const [releaseTarget, setReleaseTarget] = useState(null);
  const [requestSaleProduct, setRequestSaleProduct] = useState(null);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [cancelSaleTarget, setCancelSaleTarget] = useState(null);
  const [cancelPaymentTarget, setCancelPaymentTarget] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedSaleIds, setSelectedSaleIds] = useState([]);
  const [paymentNote, setPaymentNote] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [clientForm, setClientForm] = useState(EMPTY_CLIENT);
  const [hours, setHours] = useState('24');
  const [error, setError] = useState('');

  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );
  const clients = clientsQuery.data ?? [];
  const sales = useMemo(
    () => salesQuery.data?.sales ?? [],
    [salesQuery.data],
  );
  const payments = useMemo(
    () => paymentsQuery.data ?? [],
    [paymentsQuery.data],
  );
  const gestorName =
    authUser?.clientName || authUser?.username || authUser?.email || '';
  const commissionPercent =
    Number(settingsQuery.data?.commissionPercent) ||
    Number(salesQuery.data?.commissionPercent) ||
    5;

  const activeCount = useMemo(
    () => products.filter((product) => product.status !== 'Vendido').length,
    [products],
  );
  const availableSales = useMemo(
    () =>
      sales.filter(
        (sale) =>
          sale.status === 'Cerrada' && sale.paymentStatus === 'Por pagar',
      ),
    [sales],
  );
  const pendingSales = useMemo(
    () => sales.filter((sale) => sale.status === 'Pendiente'),
    [sales],
  );
  const acceptedSales = useMemo(
    () => sales.filter((sale) => sale.status === 'Aceptada'),
    [sales],
  );
  const closedSales = useMemo(
    () => sales.filter((sale) => sale.status === 'Cerrada'),
    [sales],
  );
  const availableAmount = useMemo(
    () =>
      availableSales.reduce(
        (sum, sale) => sum + (Number(sale.commissionAmount) || 0),
        0,
      ),
    [availableSales],
  );
  const requestedAmount = useMemo(
    () =>
      payments
        .filter((payment) => payment.status === 'Solicitada')
        .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
    [payments],
  );
  const paidAmount = useMemo(
    () =>
      payments
        .filter((payment) => payment.status === 'Cerrada')
        .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
    [payments],
  );
  const readyPayments = useMemo(
    () => payments.filter((payment) => payment.status === 'Cerrada'),
    [payments],
  );

  useEffect(() => {
    if (!paymentModalOpen) return;
    setSelectedSaleIds(availableSales.map((sale) => sale.documentId));
    setPaymentNote('');
  }, [paymentModalOpen, availableSales]);

  const openReserve = (product) => {
    const reservation = product.reservation;
    setReserveTarget(product);
    setHours('24');
    setError('');
    if (reservation) {
      setClientForm({
        clientDocumentId: reservation.clientDocumentId || '',
        clientName: reservation.clientName || '',
        clientPhone: reservation.clientPhone || '',
      });
    } else {
      setClientForm(EMPTY_CLIENT);
    }
  };

  const closeReserve = () => {
    if (reserveProduct.isPending) return;
    setReserveTarget(null);
    setError('');
  };

  const handleReserve = async () => {
    if (!reserveTarget) return;
    const phoneDigits = String(clientForm.clientPhone || '').replace(/\D/g, '');
    if (clientForm.clientName.trim().length < 2 && phoneDigits.length < 6) {
      setError('Selecciona un cliente o escribe su nombre y teléfono');
      return;
    }

    setError('');
    try {
      await reserveProduct.mutateAsync({
        documentId: reserveTarget.documentId || reserveTarget.id,
        clientDocumentId: clientForm.clientDocumentId,
        clientName: clientForm.clientName.trim(),
        clientPhone: clientForm.clientPhone.trim(),
        hours: Number(hours) || 24,
      });
      toast.success('Producto reservado para el cliente');
      setReserveTarget(null);
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        'No se pudo reservar el producto',
      );
      setError(message);
      toast.error(message);
    }
  };

  const handleRelease = async () => {
    if (!releaseTarget) return;
    try {
      await releaseProduct.mutateAsync(
        releaseTarget.documentId || releaseTarget.id,
      );
      toast.success('Reserva liberada');
      setReleaseTarget(null);
    } catch (requestError) {
      toast.error(
        getApiErrorMessage(requestError, 'No se pudo liberar la reserva'),
      );
    }
  };

  const handleCancelSale = async () => {
    if (!cancelSaleTarget) return;
    try {
      await cancelSale.mutateAsync(
        cancelSaleTarget.documentId || cancelSaleTarget.id,
      );
      toast.success('Solicitud cancelada');
      setCancelSaleTarget(null);
    } catch (requestError) {
      toast.error(
        getApiErrorMessage(requestError, 'No se pudo cancelar la solicitud'),
      );
    }
  };

  const toggleSaleSelection = (documentId) => {
    setSelectedSaleIds((current) =>
      current.includes(documentId)
        ? current.filter((id) => id !== documentId)
        : [...current, documentId],
    );
  };

  const selectedTotal = useMemo(
    () =>
      availableSales
        .filter((sale) => selectedSaleIds.includes(sale.documentId))
        .reduce((sum, sale) => sum + (Number(sale.commissionAmount) || 0), 0),
    [availableSales, selectedSaleIds],
  );

  const handleRequestPayment = async () => {
    if (selectedSaleIds.length === 0) {
      toast.error('Selecciona al menos una venta');
      return;
    }
    try {
      await createPaymentRequest.mutateAsync({
        saleDocumentIds: selectedSaleIds,
        note: paymentNote.trim(),
      });
      toast.success('Solicitud de pago enviada al administrador');
      setPaymentModalOpen(false);
    } catch (requestError) {
      toast.error(
        getApiErrorMessage(
          requestError,
          'No se pudo enviar la solicitud de pago',
        ),
      );
    }
  };

  const handleCancelPayment = async () => {
    if (!cancelPaymentTarget) return;
    try {
      await cancelPaymentRequest.mutateAsync(
        cancelPaymentTarget.documentId || cancelPaymentTarget.id,
      );
      toast.success('Solicitud de pago cancelada');
      setCancelPaymentTarget(null);
    } catch (requestError) {
      toast.error(
        getApiErrorMessage(
          requestError,
          'No se pudo cancelar la solicitud de pago',
        ),
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">Mi gestoría</h1>
          <p className="text-xs text-store-ink-muted">
            Productos, solicitudes de venta, comisiones y pagos
          </p>
        </div>
        <Badge variant="percent">
          {activeCount} activo{activeCount === 1 ? '' : 's'}
        </Badge>
      </div>

      <section className="rounded-2xl border border-brand-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-3 shadow-store-card">
        <button
          type="button"
          onClick={() => setManualOpen((current) => !current)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
              <TbTag size={16} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs font-semibold text-store-ink">
                Cómo gestionar una venta
              </span>
              <span className="block text-[10px] text-store-ink-muted">
                Manual rápido · toca para {manualOpen ? 'ocultar' : 'abrir'}
              </span>
            </span>
          </span>
          <Badge variant="brand-light" className="!px-2 !py-0.5 !text-[9px]">
            {manualOpen ? 'Ocultar' : 'Ver pasos'}
          </Badge>
        </button>
        {manualOpen ? (
          <ol className="mt-3 space-y-1.5 border-t border-brand-100 pt-3">
            {MANUAL_STEPS.map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-2 text-[10px] leading-snug text-store-ink-soft"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold text-white">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </section>

      <section className="space-y-2.5">
        <SectionTitle
          icon={TbWallet}
          title="Mis comisiones"
          hint="Comisión sobre la venta · sin envío"
        />
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-2.5">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-emerald-700">
              Disponible
            </p>
            <p className="mt-1 text-sm font-bold tabular-nums text-store-gain">
              {formatCup(availableAmount)}
            </p>
            <p className="text-[8px] text-emerald-700/80">Para solicitar</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-2.5">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-amber-700">
              Solicitado
            </p>
            <p className="mt-1 text-sm font-bold tabular-nums text-amber-800">
              {formatCup(requestedAmount)}
            </p>
            <p className="text-[8px] text-amber-700/80">En revisión</p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-2.5">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-sky-700">
              Listo / pagado
            </p>
            <p className="mt-1 text-sm font-bold tabular-nums text-sky-800">
              {formatCup(paidAmount)}
            </p>
            <p className="text-[8px] text-sky-700/80">Para recibir o recibido</p>
          </div>
        </div>
        <Button
          size="sm"
          className="w-full"
          disabled={availableSales.length === 0}
          onClick={() => setPaymentModalOpen(true)}
        >
          <TbCash size={17} aria-hidden="true" /> Solicitar pago
          {availableSales.length > 0
            ? ` (${formatCup(availableAmount)})`
            : ''}
        </Button>
        {payments.length > 0 ? (
          <div className="space-y-2">
            {payments.map((payment) => (
              <div
                key={payment.documentId || payment.id}
                className="flex items-start justify-between gap-2 rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-store-ink">
                    {formatCup(payment.amount)} ·{' '}
                    {payment.status === 'Cerrada'
                      ? 'Listo para recibir'
                      : payment.status === 'Solicitada'
                        ? 'Solicitud enviada'
                        : 'Cancelada'}
                  </p>
                  <p className="mt-0.5 text-[10px] text-store-ink-muted">
                    {payment.paymentCode}
                    {payment.origin === 'mensual'
                      ? ` · Pago mensual ${payment.monthKey || ''}`
                      : ''}
                    {payment.closedAt
                      ? ` · ${formatDateTime(payment.closedAt)}`
                      : payment.requestedAt
                        ? ` · ${formatDateTime(payment.requestedAt)}`
                        : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge
                    variant={
                      payment.status === 'Cerrada'
                        ? 'success-light'
                        : payment.status === 'Solicitada'
                          ? 'warning-light'
                          : 'neutral-light'
                    }
                    className="!px-1.5 !py-0 !text-[9px]"
                  >
                    {payment.status === 'Cerrada'
                      ? 'Listo para recibir'
                      : payment.status}
                  </Badge>
                  {payment.status === 'Solicitada' ? (
                    <button
                      type="button"
                      onClick={() => setCancelPaymentTarget(payment)}
                      className="text-[9px] font-semibold text-rose-600 underline underline-offset-2"
                    >
                      Cancelar solicitud
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {salesQuery.isLoading ? (
        <Skeleton light className="h-28 w-full rounded-2xl" />
      ) : sales.length > 0 ? (
        <section className="space-y-2.5">
          <SectionTitle
            icon={TbCalendarMonth}
            title="Mis solicitudes y ventas"
            hint={`${pendingSales.length} pendiente${
              pendingSales.length === 1 ? '' : 's'
            } · ${acceptedSales.length} aceptada${
              acceptedSales.length === 1 ? '' : 's'
            } · ${closedSales.length} cerrada${
              closedSales.length === 1 ? '' : 's'
            }`}
          />
          <div className="space-y-2">
            {sales.map((sale) => (
              <SaleRequestRow
                key={sale.documentId || sale.id}
                sale={sale}
                onCancel={setCancelSaleTarget}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-2.5">
        <SectionTitle
          icon={TbPackage}
          title="Mis productos asignados"
          hint="Envía la solicitud de venta desde aquí si ya tienes el producto"
        />
        <GestorBoard
          products={products}
          loading={productsQuery.isLoading}
          error={productsQuery.isError ? productsQuery.error : null}
          onRetry={() => productsQuery.refetch()}
          onRefresh={() => productsQuery.refetch()}
          refreshing={productsQuery.isFetching}
          onReserve={openReserve}
          onRelease={setReleaseTarget}
          onRequestSale={setRequestSaleProduct}
          onPreview={setPreviewProduct}
          commissionPercent={commissionPercent}
          releasingId={
            releaseProduct.isPending ? releaseProduct.variables : null
          }
          gestorName={gestorName}
        />
      </section>

      {readyPayments.length > 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-snug text-emerald-900">
          <strong>Pago listo:</strong> tienes {readyPayments.length} pago
          {readyPayments.length === 1 ? '' : 's'} listo
          {readyPayments.length === 1 ? '' : 's'} para recibir. Revisa el
          detalle en “Mis comisiones”.
        </div>
      ) : null}

      <Modal
        open={Boolean(reserveTarget)}
        onClose={closeReserve}
        title="Reservar para cliente"
        description={reserveTarget?.description || ''}
        size="sm"
        variant="light"
        closeOnBackdrop={!reserveProduct.isPending}
        footer={
          <>
            <Button
              variant="secondary-light"
              onClick={closeReserve}
              disabled={reserveProduct.isPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleReserve} loading={reserveProduct.isPending}>
              Guardar reserva
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-2xl bg-store-soft px-3 py-2.5 text-[11px] text-store-ink-muted">
            Precio fijo:{' '}
            <strong className="text-store-ink">
              {reserveTarget ? formatCup(reserveTarget.sellPrice) : ''}
            </strong>
            . Puedes reservarlo para un cliente mientras gestionas la venta.
          </div>

          <ClientAssociationFields
            clients={clients}
            value={clientForm}
            variant="light"
            onChange={(patch) => {
              setClientForm((current) => ({ ...current, ...patch }));
              setError('');
            }}
          />

          <Select
            label="Tiempo de reserva"
            variant="light"
            options={HOUR_OPTIONS}
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />

          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>

      <Modal
        open={paymentModalOpen}
        onClose={() => {
          if (!createPaymentRequest.isPending) setPaymentModalOpen(false);
        }}
        title="Solicitar pago"
        description="Selecciona las ventas cuya comisión quieres solicitar."
        size="sm"
        variant="light"
        closeOnBackdrop={!createPaymentRequest.isPending}
        footer={
          <>
            <Button
              variant="secondary-light"
              onClick={() => setPaymentModalOpen(false)}
              disabled={createPaymentRequest.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleRequestPayment}
              loading={createPaymentRequest.isPending}
              disabled={selectedSaleIds.length === 0}
            >
              Solicitar {formatCup(selectedTotal)}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-2">
            {availableSales.map((sale) => {
              const checked = selectedSaleIds.includes(sale.documentId);
              return (
                <label
                  key={sale.documentId}
                  className="flex cursor-pointer items-start gap-2 rounded-xl border border-store-line bg-store-surface p-2.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSaleSelection(sale.documentId)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-store-ink">
                      {sale.productName}
                    </span>
                    <span className="block text-[10px] text-store-ink-muted">
                      Venta {formatCup(sale.finalSalePrice)} · Comisión{' '}
                      {formatCup(sale.commissionAmount)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <Textarea
            label="Nota (opcional)"
            variant="light"
            rows={2}
            placeholder="Ej. Prefiero recibir en efectivo"
            value={paymentNote}
            onChange={(event) => setPaymentNote(event.target.value)}
          />
          <div className="flex items-center justify-between rounded-xl bg-store-soft px-3 py-2 text-xs">
            <span className="text-store-ink-muted">Total solicitado</span>
            <span className="font-bold tabular-nums text-store-gain">
              {formatCup(selectedTotal)}
            </span>
          </div>
        </div>
      </Modal>

      <GestorSaleRequestModal
        open={Boolean(requestSaleProduct)}
        product={requestSaleProduct}
        forceMode="con_producto"
        onClose={() => setRequestSaleProduct(null)}
      />

      <GestorProductPreviewModal
        open={Boolean(previewProduct)}
        product={previewProduct}
        commissionPercent={commissionPercent}
        onClose={() => setPreviewProduct(null)}
        onRequestSale={(product) => {
          setPreviewProduct(null);
          setRequestSaleProduct(product);
        }}
      />

      <ConfirmDialog
        open={Boolean(releaseTarget)}
        onClose={() => {
          if (!releaseProduct.isPending) setReleaseTarget(null);
        }}
        onConfirm={handleRelease}
        title="Liberar reserva"
        description={
          releaseTarget
            ? `Se quitará la reserva del producto "${releaseTarget.description}". Seguirá asignado a tu gestoría.`
            : ''
        }
        confirmLabel="Sí, liberar"
        loading={releaseProduct.isPending}
      />

      <ConfirmDialog
        open={Boolean(cancelSaleTarget)}
        onClose={() => {
          if (!cancelSale.isPending) setCancelSaleTarget(null);
        }}
        onConfirm={handleCancelSale}
        title="Cancelar solicitud de venta"
        description={`Vas a cancelar la solicitud de "${cancelSaleTarget?.productName || ''}".`}
        confirmLabel="Sí, cancelar"
        loading={cancelSale.isPending}
      />

      <ConfirmDialog
        open={Boolean(cancelPaymentTarget)}
        onClose={() => {
          if (!cancelPaymentRequest.isPending) setCancelPaymentTarget(null);
        }}
        onConfirm={handleCancelPayment}
        title="Cancelar solicitud de pago"
        description={`Vas a cancelar tu solicitud ${cancelPaymentTarget?.paymentCode || ''}. Las ventas volverán a estar disponibles para solicitar pago.`}
        confirmLabel="Sí, cancelar"
        loading={cancelPaymentRequest.isPending}
      />
    </div>
  );
}
