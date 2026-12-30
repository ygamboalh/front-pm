import { useEffect, useId, useState } from 'react';
import { TbTruckDelivery } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { formatCup } from '@/shared/lib/formatters';

export default function OrderAssignmentModal({
  open,
  order,
  messengers = [],
  loading = false,
  onClose,
  onAssign,
}) {
  const formId = useId();
  const [messengerDocumentId, setMessengerDocumentId] = useState('');
  const [fee, setFee] = useState('0');
  const [error, setError] = useState('');
  const [feeError, setFeeError] = useState('');

  useEffect(() => {
    if (!open || !order) return;
    setMessengerDocumentId(order.messengerDocumentId || '');
    const defaultFee =
      Number(order.messengerFee) > 0 ||
      order.messengerDocumentId
        ? Number(order.messengerFee) || 0
        : Number(order.deliveryTax) || 0;
    setFee(String(defaultFee));
    setError('');
    setFeeError('');
  }, [open, order]);

  if (!order) return null;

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
    await onAssign({
      messengerDocumentId,
      messengerFee: Math.round(feeNumber),
    });
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={order.messengerDocumentId ? 'Reasignar mensajero' : 'Asignar mensajero'}
      description={`Pedido ${order.code} · ${order.clientName || 'Cliente'}`}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbTruckDelivery size={18} aria-hidden="true" />
            {order.messengerDocumentId ? 'Guardar asignación' : 'Asignar y enviar'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3" noValidate>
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
            <span className="font-medium text-ink">{selectedMessenger.phone}</span>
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
            order.deliveryTax,
          )}. Puedes cambiarlo para este pedido.`}
          onChange={(event) => {
            setFee(event.target.value);
            setFeeError('');
          }}
        />

        <p className="text-[11px] leading-snug text-ink-faint">
          Al asignar un pedido confirmado pasará automáticamente a{' '}
          <strong>En camino</strong> y el mensajero recibirá una notificación.
        </p>
      </form>
    </Modal>
  );
}
