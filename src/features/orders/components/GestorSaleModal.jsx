import { useEffect, useId, useState } from 'react';
import { TbCash, TbShoppingCart } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import { formatCup } from '@/shared/lib/formatters';
import { useGestorClients } from '@/features/clientes/hooks';
import ClientAssociationFields from './ClientAssociationFields';

export default function GestorSaleModal({
  open,
  product,
  loading = false,
  onClose,
  onSubmit,
}) {
  const formId = useId();
  const clientsQuery = useGestorClients(open);
  const clients = clientsQuery.data ?? [];
  const [clientForm, setClientForm] = useState({
    clientDocumentId: '',
    clientName: '',
    clientPhone: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !product) return;
    const reservation = product.reservation;
    const activeReservation =
      reservation &&
      reservation.active !== false &&
      (!reservation.until ||
        new Date(reservation.until).getTime() > Date.now());

    if (activeReservation) {
      setClientForm({
        clientDocumentId: reservation.clientDocumentId || '',
        clientName: reservation.clientName || '',
        clientPhone: reservation.clientPhone || '',
      });
    } else {
      setClientForm({
        clientDocumentId: '',
        clientName: '',
        clientPhone: '',
      });
    }
    setError('');
  }, [open, product]);

  if (!product) return null;

  const salePrice = Number(product.sellPrice) || 0;
  const minPrice = Number(product.gestorMinPrice) || 0;
  const profit = salePrice - minPrice;
  const invalidPrices = salePrice <= 0 || minPrice < 0 || minPrice > salePrice;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const phoneDigits = String(clientForm.clientPhone || '').replace(/\D/g, '');
    if (clientForm.clientName.trim().length < 2 && phoneDigits.length < 6) {
      setError('Indica el cliente asociado a la venta');
      return;
    }
    if (invalidPrices) {
      setError('Revisa el precio de venta y el precio mínimo del producto');
      return;
    }
    setError('');
    await onSubmit({
      clientDocumentId: clientForm.clientDocumentId,
      clientName: clientForm.clientName.trim(),
      clientPhone: clientForm.clientPhone.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title="Registrar venta de gestor"
      description={product.description}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbShoppingCart size={19} aria-hidden="true" /> Registrar venta
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div className="rounded-xl border border-line bg-canvas/40 p-3">
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Precio de venta al cliente</dt>
              <dd className="font-semibold tabular-nums text-price">
                {formatCup(salePrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Entrega al negocio</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {formatCup(minPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-line/70 pt-1.5">
              <dt className="font-medium text-ink">Ganancia del gestor</dt>
              <dd
                className={`font-semibold tabular-nums ${
                  profit >= 0 ? 'text-gain' : 'text-danger'
                }`}
              >
                {formatCup(profit)}
              </dd>
            </div>
          </dl>
          {product.gestorName ? (
            <p className="mt-2 text-[10px] text-ink-faint">
              Gestor: {product.gestorName}
              {product.gestorPhone ? ` · ${product.gestorPhone}` : ''}
            </p>
          ) : null}
        </div>

        {invalidPrices ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            El precio mínimo del negocio no puede superar el precio de venta.
            Edita el producto y corrige los precios antes de registrar la venta.
          </p>
        ) : null}

        <div className="rounded-xl border border-price/25 bg-price/10 px-3 py-2 text-[11px] leading-snug text-ink-soft">
          <p className="flex items-center gap-1.5 font-semibold text-price">
            <TbCash size={16} aria-hidden="true" /> Dinero que entrega el gestor
          </p>
          <p className="mt-1">
            Al confirmar se registrará una venta de{' '}
            <strong>{formatCup(minPrice)}</strong> en Caja y el gestor se
            queda con <strong>{formatCup(Math.max(0, profit))}</strong>.
          </p>
        </div>

        <ClientAssociationFields
          clients={clients}
          value={clientForm}
          onChange={(patch) => {
            setClientForm((current) => ({ ...current, ...patch }));
            setError('');
          }}
        />

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
