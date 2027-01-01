import { useEffect, useId, useState } from 'react';
import { TbMapPin, TbTruckDelivery } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { formatCup } from '@/shared/lib/formatters';

const DELIVERY_ZONE_LABELS = {
  local: 'Local',
  localFar: 'Local alejado',
  far: 'Fuera del municipio',
};

export default function GestorSaleAcceptModal({
  open,
  sale,
  messengers = [],
  loading = false,
  onClose,
  onConfirm,
}) {
  const formId = useId();
  const [messengerDocumentId, setMessengerDocumentId] = useState('');
  const [fee, setFee] = useState('0');
  const [error, setError] = useState('');
  const [feeError, setFeeError] = useState('');

  useEffect(() => {
    if (!open || !sale) return;
    setMessengerDocumentId('');
    setFee(String(Math.round(Number(sale.deliveryTax) || 0)));
    setError('');
    setFeeError('');
  }, [open, sale]);

  if (!sale) return null;

  const selectedMessenger = messengers.find(
    (item) => item.documentId === messengerDocumentId,
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!messengerDocumentId) {
      setError('Selecciona un mensajero');
      return;
    }

    const feeNumber = Number(fee);
    if (!Number.isFinite(feeNumber) || feeNumber < 0) {
      setFeeError('Escribe una tarifa válida');
      return;
    }

    setError('');
    setFeeError('');
    await onConfirm({
      messengerDocumentId,
      messengerFee: Math.round(feeNumber),
    });
  };

  const zoneLabel =
    DELIVERY_ZONE_LABELS[sale.deliveryZone] || sale.deliveryZone || 'Local';

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title="Aceptar solicitud con envío"
      description={`${sale.productName || 'Producto'} · ${sale.gestorName || 'Gestor'}`}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbTruckDelivery size={18} aria-hidden="true" />
            Aceptar y asignar mensajero
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-[11px] leading-snug text-orange-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <TbMapPin size={15} aria-hidden="true" /> Cliente necesita mensajería
          </p>
          <p className="mt-1">
            {sale.deliveryAddress || 'Dirección por confirmar'}
          </p>
          <p className="mt-1 text-[10px] text-orange-800">
            {zoneLabel}
            {Number(sale.deliveryTax) > 0
              ? ` · Envío ${formatCup(sale.deliveryTax)}`
              : ''}
            {sale.clientName ? ` · ${sale.clientName}` : ''}
            {sale.clientPhone ? ` · ${sale.clientPhone}` : ''}
          </p>
        </div>

        <Select
          label="Mensajero"
          options={[
            { value: '', label: 'Selecciona un mensajero' },
            ...messengers.map((messenger) => ({
              value: messenger.documentId,
              label: `${messenger.name}${
                messenger.phone ? ` · ${messenger.phone}` : ''
              }`,
            })),
          ]}
          value={messengerDocumentId}
          error={error || undefined}
          onChange={(event) => {
            setMessengerDocumentId(event.target.value);
            setError('');
          }}
        />

        {messengers.length === 0 ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-800">
            No hay usuarios con rol mensajero. Créalos en Strapi y asígnales el
            rol <strong>mensajero</strong>.
          </p>
        ) : null}

        {selectedMessenger?.phone ? (
          <p className="rounded-lg bg-canvas/40 px-3 py-2 text-[11px] text-ink-muted">
            Teléfono del mensajero:{' '}
            <span className="font-medium text-ink">
              {selectedMessenger.phone}
            </span>
          </p>
        ) : null}

        <Input
          label="Tarifa del mensajero ($)"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          prefix="$"
          value={fee}
          error={feeError || undefined}
          hint={`Por defecto se usa el envío cobrado al cliente: ${formatCup(
            sale.deliveryTax,
          )}. Puedes cambiarlo para esta entrega.`}
          onChange={(event) => {
            setFee(event.target.value);
            setFeeError('');
          }}
        />

        <p className="text-[11px] leading-snug text-ink-faint">
          Al aceptar se creará el pedido de entrega y el mensajero lo recibirá
          directamente en su pestaña de pedidos.
        </p>
      </form>
    </Modal>
  );
}
