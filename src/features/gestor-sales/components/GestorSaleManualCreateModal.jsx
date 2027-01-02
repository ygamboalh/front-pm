import { useEffect, useId, useMemo, useState } from 'react';
import {
  TbPackage,
  TbSearch,
  TbShoppingBag,
  TbTruckDelivery,
  TbUser,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Textarea from '@/shared/components/ui/Textarea';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { formatCup } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { useGestorClients } from '@/features/clientes/hooks';
import { useGestores } from '@/features/orders/hooks';
import ClientAssociationFields from '@/features/orders/components/ClientAssociationFields';
import { useProducts } from '@/features/productos/hooks';
import {
  useCreateManualGestorSale,
  useGestorSaleSettings,
} from '../hooks';

const COMING_STATUSES = ['Comprado', 'Enviado'];

function isComingProduct(product) {
  return COMING_STATUSES.includes(product?.deliveredStatus);
}

function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

export default function GestorSaleManualCreateModal({
  open,
  onClose,
  onCreated,
}) {
  const formId = useId();
  const createSale = useCreateManualGestorSale();
  const gestoresQuery = useGestores(open);
  const clientsQuery = useGestorClients(open);
  const settingsQuery = useGestorSaleSettings(open);
  const [gestorDocumentId, setGestorDocumentId] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const debouncedProductSearch = useDebounce(productSearch, 250);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [saleMode, setSaleMode] = useState('sin_producto');
  const [clientForm, setClientForm] = useState({
    clientDocumentId: '',
    clientName: '',
    clientPhone: '',
  });
  const [requiresDelivery, setRequiresDelivery] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('local');
  const [deliveryTax, setDeliveryTax] = useState('');
  const [feeTouched, setFeeTouched] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const gestores = useMemo(
    () => gestoresQuery.data ?? [],
    [gestoresQuery.data],
  );
  const clients = useMemo(
    () => clientsQuery.data ?? [],
    [clientsQuery.data],
  );
  const settings = settingsQuery.data ?? {};
  const commissionPercent = Number(settings.commissionPercent) || 5;

  const productsQuery = useProducts({
    search: debouncedProductSearch,
    status: ['Recibido', 'Disponible', 'Comprado', 'Enviado'],
    pageSize: 12,
    sort: 'productDescription:asc',
  });
  const products = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data],
  );

  const zoneFee = (zone) => {
    if (zone === 'localFar') return Number(settings.localFarDeliveryTax) || 0;
    if (zone === 'far') return Number(settings.farDeliveryTax) || 0;
    return Number(settings.localDeliveryTax) || 0;
  };

  useEffect(() => {
    if (!open) return;
    setGestorDocumentId('');
    setProductSearch('');
    setSelectedProduct(null);
    setSaleMode('sin_producto');
    setClientForm({
      clientDocumentId: '',
      clientName: '',
      clientPhone: '',
    });
    setRequiresDelivery(false);
    setDeliveryAddress('');
    setDeliveryZone('local');
    setDeliveryTax(String(Number(settings.localDeliveryTax) || 0));
    setFeeTouched(false);
    setNote('');
    setError('');
    // Solo reiniciar cuando se abre el modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || !requiresDelivery || feeTouched) return;
    setDeliveryTax(String(zoneFee(deliveryZone)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requiresDelivery, feeTouched, deliveryZone, settingsQuery.data]);

  const coming = isComingProduct(selectedProduct);
  const estimatedPrice = Math.max(
    0,
    Math.round(
      Number(selectedProduct?.sellPrice) ||
        Number(selectedProduct?.outPrice) ||
        0,
    ),
  );
  const estimatedCommission = Math.round(
    (estimatedPrice * commissionPercent) / 100,
  );
  const priceAvailable = !coming && estimatedPrice > 0;

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setProductSearch('');
    if (isComingProduct(product)) setSaleMode('sin_producto');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!gestorDocumentId) {
      setError('Selecciona el gestor');
      return;
    }
    if (!selectedProduct?.documentId) {
      setError('Selecciona un producto');
      return;
    }
    const digits = phoneDigits(clientForm.clientPhone);
    if (digits.length > 0 && digits.length < 6) {
      setError('Escribe un teléfono de cliente válido o déjalo vacío');
      return;
    }
    if (requiresDelivery && deliveryAddress.trim().length < 5) {
      setError('Escribe una dirección de entrega válida');
      return;
    }
    const feeNumber = Number(deliveryTax);
    if (
      requiresDelivery &&
      (!Number.isFinite(feeNumber) || feeNumber < 0)
    ) {
      setError('Escribe un costo de envío válido');
      return;
    }

    setError('');
    try {
      const gestor = gestores.find(
        (item) => item.documentId === gestorDocumentId,
      );
      const created = await createSale.mutateAsync({
        gestorDocumentId,
        productDocumentId: selectedProduct.documentId,
        saleMode: coming ? 'sin_producto' : saleMode,
        clientDocumentId: clientForm.clientDocumentId,
        clientName: clientForm.clientName.trim(),
        clientPhone: clientForm.clientPhone.trim(),
        requiresDelivery,
        deliveryAddress: requiresDelivery ? deliveryAddress.trim() : '',
        deliveryZone: requiresDelivery ? deliveryZone : '',
        deliveryTax: requiresDelivery ? Math.round(feeNumber) || 0 : 0,
        note: note.trim(),
      });
      toast.success(
        `Solicitud creada a nombre de ${gestor?.name || 'el gestor'}`,
      );
      onCreated?.(created);
      onClose();
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        'No se pudo crear la solicitud de venta',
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
      title="Nueva solicitud de venta"
      description="Crea una solicitud manual a nombre de un gestor."
      size="lg"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbShoppingBag size={18} aria-hidden="true" /> Crear solicitud
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Select
            label="Gestor"
            options={[
              { value: '', label: 'Selecciona un gestor' },
              ...gestores.map((gestor) => ({
                value: gestor.documentId,
                label: `${gestor.name || 'Gestor'}${
                  gestor.phone ? ` · ${gestor.phone}` : ''
                }`,
              })),
            ]}
            value={gestorDocumentId}
            error={error && !gestorDocumentId ? error : undefined}
            onChange={(event) => {
              setGestorDocumentId(event.target.value);
              setError('');
            }}
          />
          {gestoresQuery.isLoading ? (
            <p className="text-[11px] text-ink-faint">Cargando gestores...</p>
          ) : null}
          {!gestoresQuery.isLoading && gestores.length === 0 ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-800">
              No hay usuarios con rol gestor.
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-ink">Producto</p>
          {selectedProduct ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas/30 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
                {resolveMediaThumbnail(selectedProduct.productImage, 'thumbnail') ? (
                  <img
                    src={resolveMediaThumbnail(
                      selectedProduct.productImage,
                      'thumbnail',
                    )}
                    alt={selectedProduct.productDescription || 'Producto'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-ink-faint">
                    <TbPackage size={22} aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold text-ink">
                  {selectedProduct.productDescription || 'Producto'}
                </p>
                <p className="mt-0.5 text-[10px] text-ink-muted">
                  {selectedProduct.category || 'Sin categoría'}
                  {' · '}
                  {coming ? 'Próximamente' : 'Disponible'}
                </p>
                <p className="mt-0.5 text-[10px] text-ink-muted">
                  Precio:{' '}
                  <span className="font-semibold text-ink">
                    {priceAvailable ? formatCup(estimatedPrice) : 'Por determinar'}
                  </span>
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setSelectedProduct(null)}
              >
                Cambiar
              </Button>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-line bg-canvas/30 p-3">
              <Input
                icon={TbSearch}
                placeholder="Buscar producto por nombre o categoría"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
              />
              <div className="max-h-52 space-y-1.5 overflow-y-auto">
                {productsQuery.isLoading ? (
                  <p className="px-2 py-3 text-[11px] text-ink-muted">
                    Cargando productos...
                  </p>
                ) : products.length === 0 ? (
                  <p className="px-2 py-3 text-[11px] text-ink-muted">
                    No se encontraron productos disponibles o próximos.
                  </p>
                ) : (
                  products.map((product) => (
                    <button
                      key={product.documentId}
                      type="button"
                      onClick={() => handleSelectProduct(product)}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-left transition hover:bg-surface-hover"
                    >
                      <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-surface-raised">
                        {resolveMediaThumbnail(product.productImage, 'thumbnail') ? (
                          <img
                            src={resolveMediaThumbnail(
                              product.productImage,
                              'thumbnail',
                            )}
                            alt={product.productDescription || 'Producto'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-ink-faint">
                            <TbPackage size={17} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-ink">
                          {product.productDescription || 'Producto'}
                        </span>
                        <span className="block truncate text-[10px] text-ink-muted">
                          {product.category || 'Sin categoría'}
                          {' · '}
                          {isComingProduct(product) ? 'Próximamente' : 'Disponible'}
                          {product.reservedForOrder ? ' · Reservado' : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold tabular-nums text-price">
                        {!isComingProduct(product) &&
                        (Number(product.sellPrice) || Number(product.outPrice) || 0) > 0
                          ? formatCup(
                              Number(product.sellPrice) || Number(product.outPrice),
                            )
                          : 'Por determinar'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {selectedProduct ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">
                Modo de venta
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    value: 'sin_producto',
                    label: 'Sin llevarlo',
                  },
                  {
                    value: 'con_producto',
                    label: 'Llevarlo',
                  },
                ].map((mode) => {
                  const disabled = mode.value === 'con_producto' && coming;
                  const active = saleMode === mode.value && !disabled;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSaleMode(mode.value)}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-[11px] font-semibold transition',
                        active
                          ? 'border-brand-500 bg-brand-500/10 text-brand-200'
                          : 'border-line bg-canvas/30 text-ink-muted hover:bg-surface-hover',
                        disabled && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] leading-snug text-ink-faint">
                Si el producto ya pertenece al gestor, se guardará como
                “Llevarlo” automáticamente.
              </p>
            </div>
            <div className="rounded-xl border border-gain/25 bg-gain/10 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Comisión estimada ({commissionPercent}%)
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-gain">
                {priceAvailable ? formatCup(estimatedCommission) : 'Por determinar'}
              </p>
              <p className="text-[10px] text-ink-muted">
                El precio final se confirma al cerrar la venta.
              </p>
            </div>
          </div>
        ) : null}

        <div className="space-y-2 rounded-xl border border-line bg-canvas/30 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <TbUser size={15} aria-hidden="true" /> Cliente (opcional)
          </p>
          <ClientAssociationFields
            clients={clients}
            value={clientForm}
            onChange={(patch) => {
              setClientForm((current) => ({ ...current, ...patch }));
              setError('');
            }}
          />
        </div>

        <div className="space-y-2 rounded-xl border border-line bg-canvas/30 p-3">
          <label className="flex cursor-pointer items-start gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={requiresDelivery}
              onChange={(event) => {
                const checked = event.target.checked;
                setRequiresDelivery(checked);
                if (checked && !feeTouched) {
                  setDeliveryTax(String(zoneFee(deliveryZone)));
                }
                setError('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
            />
            <span>
              <strong className="block font-semibold">
                El cliente necesita envío a domicilio
              </strong>
              <span className="mt-0.5 block text-[10px] text-ink-muted">
                La entrega se creará y asignará al aceptar la solicitud.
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
                      label: `Local alejado (${formatCup(zoneFee('localFar'))})`,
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
                    if (!feeTouched) setDeliveryTax(String(zoneFee(zone)));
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
                    setFeeTouched(true);
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <Textarea
          label="Nota (opcional)"
          rows={2}
          placeholder="Detalles adicionales de la solicitud..."
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />

        {error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
