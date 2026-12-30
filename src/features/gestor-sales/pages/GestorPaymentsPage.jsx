import { useEffect, useId, useMemo, useState } from 'react';
import {
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbClock,
  TbRefresh,
  TbUser,
  TbWallet,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Modal from '@/shared/components/ui/Modal';
import Select from '@/shared/components/ui/Select';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDateTime, formatNumber } from '@/shared/lib/formatters';
import { useGestores } from '@/features/orders/hooks';
import {
  useAdminGestorPayments,
  useCancelAdminGestorPayment,
  useCloseGestorPayment,
  useCreateMonthlyGestorPayment,
} from '../hooks';

const STATUS_FILTERS = [
  { value: 'Solicitada', label: 'Solicitudes pendientes' },
  { value: 'Cerrada', label: 'Pagadas / cerradas' },
  { value: 'Cancelada', label: 'Canceladas' },
  { value: '', label: 'Todas' },
];

const STATUS_VARIANTS = {
  Solicitada: 'warning',
  Cerrada: 'success',
  Cancelada: 'neutral',
};

const METHOD_OPTIONS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'otro', label: 'Otro' },
];

function ClosePaymentModal({ payment, loading, onClose, onSubmit }) {
  const formId = useId();
  const [method, setMethod] = useState('efectivo');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!payment) return;
    setMethod('efectivo');
    setNote('');
  }, [payment]);

  if (!payment) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({ method, note: note.trim() });
  };

  return (
    <Modal
      open
      onClose={loading ? undefined : onClose}
      title="Cerrar solicitud de pago"
      description={`${payment.gestorName || 'Gestor'} · ${formatCup(payment.amount)}`}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbCheck size={18} aria-hidden="true" /> Cerrar pago
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3">
        <div className="rounded-xl border border-price/25 bg-price/10 p-3 text-[11px] leading-snug text-ink-soft">
          Al cerrar el pago se registrará un <strong>gasto operativo</strong> en
          Caja por <strong>{formatCup(payment.amount)}</strong>, las ventas
          incluidas pasarán a pagadas y el gestor recibirá la notificación de
          que ya puede recibir su dinero.
        </div>
        <Select
          label="Método de pago"
          options={METHOD_OPTIONS}
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        />
        <Input
          label="Nota / referencia (opcional)"
          placeholder="Ej. Recibe en efectivo el viernes"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </form>
    </Modal>
  );
}

function PaymentCard({ payment, onClose, onCancel, busy }) {
  const isClosed = payment.status === 'Cerrada';
  const isPending = payment.status === 'Solicitada';
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold text-ink-faint">
            {payment.paymentCode}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
            <TbUser size={16} className="text-ink-faint" aria-hidden="true" />
            <span className="truncate">{payment.gestorName || 'Gestor'}</span>
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <TbClock size={12} aria-hidden="true" />
              {payment.requestedAt ? formatDateTime(payment.requestedAt) : '—'}
            </span>
            <span>
              {payment.origin === 'mensual'
                ? `Pago mensual ${payment.monthKey || ''}`
                : 'Solicitud del gestor'}
            </span>
            {payment.method ? <span>· {payment.method}</span> : null}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xl font-bold tabular-nums text-gain">
            {formatCup(payment.amount)}
          </p>
          <div className="mt-1 flex flex-wrap justify-end gap-1">
            <Badge variant={STATUS_VARIANTS[payment.status] || 'neutral'}>
              {payment.status === 'Cerrada' ? 'Cerrada' : payment.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-1.5 rounded-xl border border-line bg-canvas/40 p-2.5">
        {(payment.items ?? []).map((item) => (
          <div
            key={item.saleDocumentId || item.saleCode}
            className="flex items-start justify-between gap-2 text-[11px]"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">
                {item.productName || 'Producto'}
              </p>
              <p className="text-[9px] text-ink-faint">
                {item.saleCode || ''} · Venta {formatCup(item.salePrice)}
              </p>
            </div>
            <p className="shrink-0 font-semibold tabular-nums text-gain">
              {formatCup(item.commissionAmount)}
            </p>
          </div>
        ))}
      </div>

      {isClosed ? (
        <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-store-gain ring-1 ring-inset ring-emerald-200">
          <TbWallet size={13} aria-hidden="true" />
          Listo para recibir
          {payment.closedAt ? ` · ${formatDateTime(payment.closedAt)}` : ''}
        </p>
      ) : null}
      {payment.note ? (
        <p className="mt-2 text-[10px] text-ink-muted">Nota: {payment.note}</p>
      ) : null}

      {isPending ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={onClose} disabled={busy}>
            <TbCheck size={16} aria-hidden="true" /> Cerrar solicitud
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={onCancel}
            disabled={busy}
          >
            <TbX size={16} aria-hidden="true" /> Cancelar
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export default function GestorPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState('Solicitada');
  const [closeTarget, setCloseTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [monthlyForm, setMonthlyForm] = useState({
    gestorDocumentId: '',
    monthKey: new Date().toISOString().slice(0, 7),
    method: 'efectivo',
    note: '',
  });
  const [monthlyConfirm, setMonthlyConfirm] = useState(false);

  const paymentsQuery = useAdminGestorPayments({ status: statusFilter });
  const gestoresQuery = useGestores();
  const closePayment = useCloseGestorPayment();
  const cancelPayment = useCancelAdminGestorPayment();
  const monthlyPayment = useCreateMonthlyGestorPayment();

  const payments = useMemo(
    () => paymentsQuery.data ?? [],
    [paymentsQuery.data],
  );
  const gestores = useMemo(
    () => gestoresQuery.data ?? [],
    [gestoresQuery.data],
  );

  const handleClose = async ({ method, note }) => {
    if (!closeTarget) return;
    try {
      await closePayment.mutateAsync({
        documentId: closeTarget.documentId || closeTarget.id,
        method,
        note,
      });
      toast.success(
        'Pago cerrado, gasto operativo registrado y gestor notificado',
      );
      setCloseTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo cerrar el pago'));
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelPayment.mutateAsync(
        cancelTarget.documentId || cancelTarget.id,
      );
      toast.success('Solicitud cancelada; las ventas vuelven a estar por pagar');
      setCancelTarget(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo cancelar la solicitud'),
      );
    }
  };

  const handleMonthly = async () => {
    if (!monthlyForm.gestorDocumentId) {
      toast.error('Selecciona un gestor');
      return;
    }
    if (!monthlyForm.monthKey) {
      toast.error('Selecciona un mes');
      return;
    }
    try {
      const payment = await monthlyPayment.mutateAsync({
        gestorDocumentId: monthlyForm.gestorDocumentId,
        monthKey: monthlyForm.monthKey,
        method: monthlyForm.method,
        note: monthlyForm.note.trim(),
      });
      toast.success(
        `Pago mensual cerrado por ${formatCup(payment?.amount || 0)}`,
      );
      setMonthlyConfirm(false);
      setMonthlyForm((current) => ({ ...current, note: '' }));
      setStatusFilter('Cerrada');
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo cerrar el pago mensual'),
      );
      setMonthlyConfirm(false);
    }
  };

  const selectedGestor = gestores.find(
    (gestor) => gestor.documentId === monthlyForm.gestorDocumentId,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Pagos a gestores"
        description="Solicitudes de pago de gestores, cierre de pagos y gasto operativo en Caja."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              {formatNumber(payments.length)} en esta vista
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => paymentsQuery.refetch()}
              loading={paymentsQuery.isFetching}
            >
              <TbRefresh size={16} aria-hidden="true" /> Actualizar
            </Button>
          </div>
        }
      />

      <Card className="p-4">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <TbCalendarMonth size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-ink">
              Cerrar pago mensual
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
              Agrupa todas las comisiones pendientes del gestor en el mes
              seleccionado, incluidas las que estén en solicitudes pendientes.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                label="Gestor"
                options={[
                  { value: '', label: 'Selecciona un gestor' },
                  ...gestores.map((gestor) => ({
                    value: gestor.documentId,
                    label: gestor.name || 'Gestor',
                  })),
                ]}
                value={monthlyForm.gestorDocumentId}
                onChange={(event) =>
                  setMonthlyForm((current) => ({
                    ...current,
                    gestorDocumentId: event.target.value,
                  }))
                }
              />
              <Input
                label="Mes"
                type="month"
                value={monthlyForm.monthKey}
                onChange={(event) =>
                  setMonthlyForm((current) => ({
                    ...current,
                    monthKey: event.target.value,
                  }))
                }
              />
              <Select
                label="Método"
                options={METHOD_OPTIONS}
                value={monthlyForm.method}
                onChange={(event) =>
                  setMonthlyForm((current) => ({
                    ...current,
                    method: event.target.value,
                  }))
                }
              />
              <Input
                label="Nota (opcional)"
                placeholder="Ej. Pago de diciembre"
                value={monthlyForm.note}
                onChange={(event) =>
                  setMonthlyForm((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
              />
            </div>
            <div className="mt-3">
              <Button
                size="sm"
                onClick={() => setMonthlyConfirm(true)}
                disabled={
                  !monthlyForm.gestorDocumentId ||
                  !monthlyForm.monthKey ||
                  monthlyPayment.isPending
                }
              >
                <TbCash size={16} aria-hidden="true" /> Cerrar pago del mes
              </Button>
            </div>
          </div>
        </div>
      </Card>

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

      {paymentsQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-56 w-full rounded-lg" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <TbWallet size={40} className="mx-auto text-ink-faint" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">
            No hay pagos en esta vista
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Las solicitudes de pago de los gestores y los pagos cerrados
            aparecerán aquí.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {payments.map((payment) => (
            <PaymentCard
              key={payment.documentId || payment.id}
              payment={payment}
              busy={
                (closePayment.isPending &&
                  closePayment.variables?.documentId === payment.documentId) ||
                (cancelPayment.isPending &&
                  cancelPayment.variables === payment.documentId)
              }
              onClose={() => setCloseTarget(payment)}
              onCancel={() => setCancelTarget(payment)}
            />
          ))}
        </div>
      )}

      <ClosePaymentModal
        payment={closeTarget}
        loading={closePayment.isPending}
        onClose={() => {
          if (!closePayment.isPending) setCloseTarget(null);
        }}
        onSubmit={handleClose}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelPayment.isPending) setCancelTarget(null);
        }}
        onConfirm={handleCancel}
        title="Cancelar solicitud de pago"
        description={`Vas a cancelar la solicitud ${cancelTarget?.paymentCode || ''} de ${cancelTarget?.gestorName || 'el gestor'}. Las ventas incluidas volverán a estar disponibles para solicitar pago.`}
        confirmLabel="Sí, cancelar"
        loading={cancelPayment.isPending}
      />

      <ConfirmDialog
        open={monthlyConfirm}
        onClose={() => {
          if (!monthlyPayment.isPending) setMonthlyConfirm(false);
        }}
        onConfirm={handleMonthly}
        title="Cerrar pago mensual"
        description={`Vas a cerrar el pago mensual de ${
          selectedGestor?.name || 'el gestor'
        } para ${monthlyForm.monthKey}. Se incluirán todas las comisiones pendientes del mes, se registrará el gasto operativo en Caja y se notificará al gestor.`}
        confirmLabel="Sí, cerrar pago"
        variant="primary"
        loading={monthlyPayment.isPending}
      />
    </div>
  );
}
