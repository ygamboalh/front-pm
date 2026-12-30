import { useEffect, useId, useMemo, useState } from 'react';
import {
  TbCash,
  TbPackage,
  TbPercentage,
  TbShoppingBag,
  TbTruckDelivery,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Textarea from '@/shared/components/ui/Textarea';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { useGestorClients } from '@/features/clientes/hooks';
import ClientAssociationFields from '@/features/orders/components/ClientAssociationFields';
import { resolveStoreImage } from '@/features/tienda-online/api';
import {
  useCreateGestorSale,
  useGestorSaleSettings,
} from '../hooks';

function normalizeProduct(product) {
  if (!product) return null;
  const status = product.status;
  const coming =
    product.productStatus === 'coming' ||
    status === 'coming' ||
    ['Comprado', 'Enviado'].includes(status);
  const rawImage =
    product.imageThumb ||
    product.image ||
    (Array.isArray(product.productImage)
      ? product.productImage[0]?.formats?.thumbnail?.url ||
        product.productImage[0]?.url
      : null) ||
    null;
  const image = resolveStoreImage(rawImage);
  const price =
    Number(product.sellPrice) ||
    Number(product.finalPrice) ||
    Number(product.price) ||
    Number(product.outPrice) ||
    0;

  return {
    documentId: product.documentId || product.id || '',
    description: product.productDescription || product.description || 'Producto',
    category: product.category || '',
    condition: product.condition || '',
    image,
    price: Math.max(0, Math.round(price)),
    coming,
  };
}

export default function GestorSaleRequestModal({
  open,
  product,
  forceMode = '',
  onClose,
  onCreated,
}) {
  const formId = useId();
  const createSale = useCreateGestorSale();
  const settingsQuery = useGestorSaleSettings(open);
  const clientsQuery = useGestorClients(open);
  const [clientForm, setClientForm] = useState({
    clientDocumentId: '',
    clientName: '',
    clientPhone: '',
  });
  const [saleMode, setSaleMode] = useState('sin_producto');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const normalized = useMemo(() => normalizeProduct(product), [product]);
  const clients = useMemo(
    () => clientsQuery.data ?? [],
    [clientsQuery.data],
  );
  const commissionPercent = useMemo(() => {
    const fromQuery = Number(settingsQuery.data?.commissionPercent);
    return Number.isFinite(fromQuery) ? fromQuery : 5;
  }, [settingsQuery.data]);

  useEffect(() => {
    if (!open || !normalized) return;
    setClientForm({
      clientDocumentId: '',
      clientName: '',
      clientPhone: '',
    });
    setSaleMode(
      forceMode ||
        (normalized.coming ? 'sin_producto' : 'sin_producto'),
    );
    setNote('');
    setError('');
  }, [open, normalized, forceMode]);

  if (!normalized) return null;

  const estimatedPrice = normalized.price;
  const estimatedCommission =
    estimatedPrice > 0
      ? Math.round((estimatedPrice * commissionPercent) / 100)
      : 0;
  const lockedMode = Boolean(forceMode) || normalized.coming;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const digits = String(clientForm.clientPhone || '').replace(/\D/g, '');
    if (digits.length > 0 && digits.length < 6) {
      setError('Escribe un teléfono de cliente válido o déjalo vacío');
      return;
    }

    setError('');
    try {
      const created = await createSale.mutateAsync({
        productDocumentId: normalized.documentId,
        saleMode: lockedMode
          ? forceMode || 'sin_producto'
          : saleMode,
        clientDocumentId: clientForm.clientDocumentId,
        clientName: clientForm.clientName.trim(),
        clientPhone: clientForm.clientPhone.trim(),
        note: note.trim(),
      });
      toast.success('Solicitud de venta enviada al administrador');
      onCreated?.(created);
      onClose();
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        'No se pudo enviar la solicitud de venta',
      );
      setError(message);
      toast.error(message);
    }
  };

  const loading = createSale.isPending;

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title="Solicitud de venta"
      description="Revisa los datos antes de enviar la solicitud al administrador."
      size="sm"
      variant="light"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button
            variant="secondary-light"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbShoppingBag size={18} aria-hidden="true" />
            Enviar solicitud
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex items-center gap-3 rounded-2xl border border-store-line bg-store-soft/60 p-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-store-surface">
            {normalized.image ? (
              <img
                src={normalized.image}
                alt={normalized.description}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                <TbPackage size={24} aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
              {normalized.category || 'Producto'}
            </p>
            <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-store-ink">
              {normalized.description}
            </p>
            {normalized.condition ? (
              <p className="mt-0.5 text-[10px] text-store-ink-muted">
                {normalized.condition}
              </p>
            ) : null}
            <span
              className={cn(
                'mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold',
                normalized.coming
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800',
              )}
            >
              {normalized.coming ? 'Próximamente' : 'Disponible'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-store-line bg-store-surface p-3">
            <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
              <TbCash size={13} aria-hidden="true" /> Precio de venta
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-store-price">
              {estimatedPrice > 0 ? formatCup(estimatedPrice) : 'Por definir'}
            </p>
            <p className="mt-0.5 text-[9px] leading-tight text-store-ink-muted">
              El administrador confirmará el precio final al cerrar la venta.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-emerald-700">
              <TbPercentage size={13} aria-hidden="true" /> Tu comisión (
              {commissionPercent}%)
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-store-gain">
              {estimatedPrice > 0
                ? formatCup(estimatedCommission)
                : `${commissionPercent}% final`}
            </p>
            <p className="mt-0.5 text-[9px] leading-tight text-emerald-700/80">
              Calculada sobre la venta, sin incluir envío.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-store-ink">
            ¿Cómo vas a gestionar el producto?
          </p>
          {lockedMode ? (
            <div className="flex items-start gap-2 rounded-xl border border-store-line bg-store-soft px-3 py-2 text-[11px] text-store-ink-soft">
              <TbTruckDelivery
                size={16}
                className="mt-0.5 shrink-0 text-brand-700"
                aria-hidden="true"
              />
              <span>
                {normalized.coming
                  ? 'Producto Próximamente: la solicitud queda como preventa y el administrador la revisará cuando esté disponible.'
                  : 'Producto asignado a tu gestoría: la venta se solicita desde tu cuenta y el administrador la cierra.'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  value: 'sin_producto',
                  title: 'Sin llevarlo',
                  hint: 'Lo promocionas y el admin cierra la venta.',
                },
                {
                  value: 'con_producto',
                  title: 'Llevarlo',
                  hint: 'Se aparta la unidad para tu solicitud.',
                },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSaleMode(option.value)}
                  className={cn(
                    'rounded-xl border p-2.5 text-left transition',
                    saleMode === option.value
                      ? 'border-brand-500 bg-brand-500/10 ring-1 ring-brand-500/30'
                      : 'border-store-line bg-store-surface hover:bg-store-soft',
                  )}
                >
                  <p className="text-[11px] font-semibold text-store-ink">
                    {option.title}
                  </p>
                  <p className="mt-0.5 text-[9px] leading-tight text-store-ink-muted">
                    {option.hint}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-2xl border border-store-line bg-store-surface p-3">
          <p className="text-[11px] font-semibold text-store-ink">
            Cliente (opcional)
          </p>
          <ClientAssociationFields
            clients={clients}
            value={clientForm}
            variant="light"
            onChange={(patch) => {
              setClientForm((current) => ({ ...current, ...patch }));
              setError('');
            }}
          />
        </div>

        <Textarea
          label="Nota para el administrador (opcional)"
          variant="light"
          rows={2}
          placeholder="Ej. Cliente interesado, detalles de entrega o precio acordado"
          value={note}
          onChange={(event) => setNote(event.target.value)}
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
