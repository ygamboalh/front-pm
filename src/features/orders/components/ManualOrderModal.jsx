import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  TbPackage,
  TbPlus,
  TbSearch,
  TbShoppingCart,
  TbTrash,
  TbTruckDelivery,
  TbUserCheck,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Textarea from '@/shared/components/ui/Textarea';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { formatCup } from '@/shared/lib/formatters';
import { useGestorClients } from '@/features/clientes/hooks';
import { useConfiguration } from '@/features/configuracion/hooks';
import { useProducts } from '@/features/productos/hooks';
import { useCreateManualOrder, useMessengers } from '../hooks';

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function zoneFee(zone, configuration) {
  if (zone === 'localFar') {
    return Number(configuration?.localFarDeliveryTax) || 0;
  }
  if (zone === 'far') {
    return Number(configuration?.farDeliveryTax) || 0;
  }
  if (zone === 'local') {
    return Number(configuration?.localDeliveryTax) || 0;
  }
  return 0;
}

export default function ManualOrderModal({ open, onClose, onCreated }) {
  const formId = useId();
  const manualId = useRef(1);
  const createOrder = useCreateManualOrder();
  const clientsQuery = useGestorClients(open);
  const messengersQuery = useMessengers(open);
  const configurationQuery = useConfiguration();

  const [clientDocumentId, setClientDocumentId] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const debouncedProductSearch = useDebounce(productSearch, 250);
  const [items, setItems] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('local');
  const [deliveryTax, setDeliveryTax] = useState('');
  const [feeTouched, setFeeTouched] = useState(false);
  const [discountAmount, setDiscountAmount] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [note, setNote] = useState('');
  const [messengerDocumentId, setMessengerDocumentId] = useState('');
  const [messengerFee, setMessengerFee] = useState('');
  const [error, setError] = useState('');

  const configuration = configurationQuery.data;
  const clients = useMemo(
    () => clientsQuery.data ?? [],
    [clientsQuery.data],
  );
  const messengers = useMemo(
    () => messengersQuery.data ?? [],
    [messengersQuery.data],
  );

  const productsQuery = useProducts({
    search: debouncedProductSearch,
    status: ['Recibido', 'Disponible'],
    stock: 'stock',
    pageSize: 12,
    sort: 'productDescription:asc',
  });
  const products = useMemo(
    () =>
      (productsQuery.data?.items ?? []).filter(
        (product) => !product.reservedForOrder,
      ),
    [productsQuery.data],
  );

  useEffect(() => {
    if (!open || feeTouched || !configuration) return;
    setDeliveryTax(String(zoneFee(deliveryZone, configuration)));
  }, [open, feeTouched, configuration, deliveryZone]);

  const selectedClient = clients.find(
    (client) => client.documentId === clientDocumentId,
  );
  const selectedMessenger = messengers.find(
    (messenger) => messenger.documentId === messengerDocumentId,
  );

  const clientMatches = useMemo(() => {
    const term = normalize(clientSearch);
    if (term.length < 2) return [];
    const digits = phoneDigits(clientSearch);
    return clients
      .filter((client) => {
        const name = normalize(client.name);
        const email = normalize(client.email);
        const phone = phoneDigits(client.phone);
        return (
          name.includes(term) ||
          email.includes(term) ||
          (digits.length >= 2 && phone.includes(digits))
        );
      })
      .slice(0, 5);
  }, [clients, clientSearch]);

  const selectedProductIds = useMemo(
    () =>
      new Set(
        items
          .map((item) => item.productDocumentId)
          .filter(Boolean),
      ),
    [items],
  );

  const handleSelectClient = (client) => {
    setClientDocumentId(client.documentId || '');
    setClientName(client.name || '');
    setClientPhone(client.phone || '');
    setClientSearch('');
    setError('');
  };

  const handleAddProduct = (product) => {
    if (selectedProductIds.has(product.documentId)) return;
    const price =
      Number(product.sellPrice) || Number(product.outPrice) || 0;
    setItems((current) => [
      ...current,
      {
        key: product.documentId,
        productDocumentId: product.documentId,
        productName: product.productDescription || 'Producto',
        productCategory: product.category || '',
        quantity: 1,
        price: String(price),
        image: resolveMediaThumbnail(product.productImage, 'thumbnail'),
      },
    ]);
    setProductSearch('');
    setError('');
  };

  const handleAddManualItem = () => {
    const key = `manual-${manualId.current}`;
    manualId.current += 1;
    setItems((current) => [
      ...current,
      {
        key,
        productDocumentId: '',
        productName: '',
        productCategory: '',
        quantity: '1',
        price: '',
        image: null,
      },
    ]);
    setError('');
  };

  const updateItem = (key, patch) => {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
    setError('');
  };

  const removeItem = (key) => {
    setItems((current) => current.filter((item) => item.key !== key));
  };

  const handleZoneChange = (zone) => {
    setDeliveryZone(zone);
    setFeeTouched(false);
    if (zone === 'custom') {
      setDeliveryTax('');
    } else {
      setDeliveryTax(String(zoneFee(zone, configuration)));
    }
  };

  const handleMessengerChange = (value) => {
    setMessengerDocumentId(value);
    if (!value) {
      setMessengerFee('');
      return;
    }
    setMessengerFee((current) =>
      current === '' ? String(Number(deliveryTax) || 0) : current,
    );
  };

  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      Math.max(0, Math.round(Number(item.price) || 0)) *
        Math.max(1, Math.floor(Number(item.quantity) || 1)),
    0,
  );
  const discount = Math.min(
    subtotal,
    Math.max(0, Math.round(Number(discountAmount) || 0)),
  );
  const deliveryFee = Math.max(0, Math.round(Number(deliveryTax) || 0));
  const productPrice = Math.max(0, subtotal - discount);
  const total = productPrice + deliveryFee;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (clientName.trim().length < 2) {
      setError('Escribe el nombre del cliente');
      return;
    }
    if (phoneDigits(clientPhone).length < 6) {
      setError('Escribe un teléfono de cliente válido');
      return;
    }
    if (items.length === 0) {
      setError('Agrega al menos un producto al pedido');
      return;
    }
    for (const item of items) {
      if (
        !item.productDocumentId &&
        String(item.productName || '').trim().length < 2
      ) {
        setError('Escribe el nombre de todos los productos manuales');
        return;
      }
      const price = Number(item.price);
      if (
        String(item.price ?? '').trim() === '' ||
        !Number.isFinite(price) ||
        price <= 0
      ) {
        setError('Revisa los precios de los productos');
        return;
      }
      if (
        !item.productDocumentId &&
        (!Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) < 1)
      ) {
        setError('Revisa las cantidades de los productos');
        return;
      }
    }
    if (deliveryAddress.trim().length < 5) {
      setError('Escribe una dirección de entrega válida');
      return;
    }
    if (messengerDocumentId) {
      const feeNumber = Number(messengerFee);
      if (!Number.isFinite(feeNumber) || feeNumber < 0) {
        setError('Escribe una tarifa válida para el mensajero');
        return;
      }
    }

    setError('');
    try {
      const created = await createOrder.mutateAsync({
        clientDocumentId,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        items: items.map((item) => ({
          productDocumentId: item.productDocumentId || '',
          productName: item.productName.trim(),
          productCategory: item.productCategory.trim() || 'Producto',
          quantity: item.productDocumentId
            ? 1
            : Math.max(1, Math.floor(Number(item.quantity) || 1)),
          price: Math.round(Number(item.price) || 0),
        })),
        deliveryAddress: deliveryAddress.trim(),
        deliveryZone,
        deliveryTax: deliveryFee,
        discountAmount: discount,
        discountLabel: discountLabel.trim(),
        note: note.trim(),
        messengerDocumentId,
        messengerFee: messengerDocumentId
          ? Math.round(Number(messengerFee) || 0)
          : undefined,
        status: messengerDocumentId ? 'En camino' : 'Confirmada',
      });
      toast.success(
        messengerDocumentId
          ? 'Pedido creado y asignado al mensajero'
          : 'Pedido manual creado',
      );
      onCreated?.(created);
      onClose();
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        'No se pudo crear el pedido',
      );
      setError(message);
      toast.error(message);
    }
  };

  const loading = createOrder.isPending;

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title="Nuevo pedido manual"
      description="Registra un pedido de WhatsApp o presencial con todos sus detalles."
      size="lg"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbShoppingCart size={19} aria-hidden="true" />
            Crear pedido
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <TbUserCheck size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Cliente</h3>
              <p className="text-[11px] text-ink-muted">
                Asocia un cliente registrado o escríbelo manualmente.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Input
              label="Buscar cliente registrado"
              icon={TbSearch}
              iconSize={17}
              placeholder="Nombre o teléfono (opcional)"
              value={clientSearch}
              onChange={(event) => setClientSearch(event.target.value)}
            />
            {clientSearch.trim().length >= 2 ? (
              <div className="overflow-hidden rounded-xl border border-line bg-surface-raised shadow-sm">
                {clientMatches.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-ink-muted">
                    Sin coincidencias. Puedes escribir nombre y teléfono abajo.
                  </p>
                ) : (
                  clientMatches.map((client) => (
                    <button
                      key={client.documentId || client.id}
                      type="button"
                      onClick={() => handleSelectClient(client)}
                      className="flex w-full items-center justify-between gap-2 border-b border-line px-3 py-2 text-left text-xs transition last:border-b-0 hover:bg-surface-hover"
                    >
                      <span className="truncate font-semibold text-ink">
                        {client.name || 'Cliente'}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums text-ink-muted">
                        {client.phone || 'Sin teléfono'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {clientDocumentId ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-medium text-sky-800 ring-1 ring-inset ring-sky-200">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <TbUserCheck size={15} aria-hidden="true" />
                <span className="truncate">
                  Cliente asociado: {selectedClient?.name || clientName}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setClientDocumentId('')}
                className="shrink-0 text-[10px] font-semibold underline underline-offset-2"
              >
                Quitar
              </button>
            </div>
          ) : null}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Input
              label="Nombre del cliente"
              placeholder="Nombre y apellidos"
              value={clientName}
              onChange={(event) => {
                setClientName(event.target.value);
                setError('');
              }}
            />
            <Input
              label="Teléfono del cliente"
              type="tel"
              inputMode="tel"
              placeholder="5354805750"
              value={clientPhone}
              onChange={(event) => {
                setClientPhone(event.target.value);
                setError('');
              }}
            />
          </div>
        </section>

        <section className="space-y-3 border-t border-line/70 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TbPackage size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Productos</h3>
              <p className="text-[11px] text-ink-muted">
                Agrega unidades del inventario o productos manuales.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Input
              label="Buscar producto en inventario"
              icon={TbSearch}
              iconSize={17}
              placeholder="Nombre o categoría"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
            />
            {debouncedProductSearch.trim().length >= 2 ? (
              <div className="max-h-64 overflow-y-auto rounded-xl border border-line bg-surface-raised shadow-sm">
                {productsQuery.isLoading ? (
                  <p className="px-3 py-2 text-[11px] text-ink-muted">
                    Buscando productos…
                  </p>
                ) : products.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-ink-muted">
                    No hay productos disponibles con ese nombre. Puedes agregarlo
                    como producto manual.
                  </p>
                ) : (
                  products.map((product) => {
                    const added = selectedProductIds.has(product.documentId);
                    const image = resolveMediaThumbnail(
                      product.productImage,
                      'thumbnail',
                    );
                    return (
                      <div
                        key={product.documentId}
                        className="flex items-center gap-2.5 border-b border-line px-2.5 py-2 last:border-b-0"
                      >
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-canvas">
                          {image ? (
                            <img
                              src={image}
                              alt={product.productDescription}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-ink-faint">
                              <TbPackage size={17} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-xs font-semibold text-ink">
                            {product.productDescription}
                          </p>
                          <p className="text-[10px] text-ink-muted">
                            {product.category || 'Sin categoría'} ·{' '}
                            {formatCup(
                              Number(product.sellPrice) ||
                                Number(product.outPrice) ||
                                0,
                            )}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={added ? 'secondary' : 'primary'}
                          disabled={added}
                          onClick={() => handleAddProduct(product)}
                        >
                          <TbPlus size={16} aria-hidden="true" />
                          {added ? 'Agregado' : 'Agregar'}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleAddManualItem}
            >
              <TbPlus size={17} aria-hidden="true" /> Agregar producto manual
            </Button>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-canvas/30 px-4 py-5 text-center text-[11px] text-ink-muted">
              Busca un producto del inventario o agrega una línea manual.
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => {
                const isCatalog = Boolean(item.productDocumentId);
                return (
                  <div
                    key={item.key}
                    className="space-y-2.5 rounded-xl border border-line bg-canvas/30 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-ink-faint">
                              <TbPackage size={19} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-xs font-semibold text-ink">
                            {isCatalog
                              ? item.productName
                              : 'Producto manual'}
                          </p>
                          <p className="text-[10px] text-ink-faint">
                            {isCatalog
                              ? `${item.productCategory || 'Sin categoría'} · Inventario`
                              : 'Sin inventario asociado'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label="Quitar producto"
                        title="Quitar producto"
                        className="rounded-lg p-1.5 text-danger transition hover:bg-danger/10"
                      >
                        <TbTrash size={17} aria-hidden="true" />
                      </button>
                    </div>

                    {!isCatalog ? (
                      <Input
                        label="Nombre del producto"
                        placeholder="Descripción del producto"
                        value={item.productName}
                        onChange={(event) =>
                          updateItem(item.key, {
                            productName: event.target.value,
                          })
                        }
                      />
                    ) : null}

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {!isCatalog ? (
                        <Input
                          label="Categoría"
                          placeholder="Ej. Zapatos"
                          value={item.productCategory}
                          onChange={(event) =>
                            updateItem(item.key, {
                              productCategory: event.target.value,
                            })
                          }
                        />
                      ) : null}
                      {!isCatalog ? (
                        <Input
                          label="Cantidad"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(item.key, {
                              quantity: event.target.value,
                            })
                          }
                        />
                      ) : null}
                      <Input
                        label="Precio unitario ($)"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        prefix="$"
                        tone="price"
                        value={item.price}
                        onChange={(event) =>
                          updateItem(item.key, { price: event.target.value })
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-3 border-t border-line/70 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <TbTruckDelivery size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Entrega y cobro</h3>
              <p className="text-[11px] text-ink-muted">
                Dirección, zona, envío y notas del pedido.
              </p>
            </div>
          </div>

          <Textarea
            label="Dirección de entrega"
            rows={2}
            placeholder="Calle, número, referencias…"
            value={deliveryAddress}
            onChange={(event) => {
              setDeliveryAddress(event.target.value);
              setError('');
            }}
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Select
              label="Zona de entrega"
              options={[
                {
                  value: 'local',
                  label: `Local (${formatCup(
                    Number(configuration?.localDeliveryTax) || 0,
                  )})`,
                },
                {
                  value: 'localFar',
                  label: `Local alejado (${formatCup(
                    Number(configuration?.localFarDeliveryTax) || 0,
                  )})`,
                },
                {
                  value: 'far',
                  label: `Fuera del municipio (${formatCup(
                    Number(configuration?.farDeliveryTax) || 0,
                  )})`,
                },
                { value: 'custom', label: 'Personalizada / acordada' },
              ]}
              value={deliveryZone}
              onChange={(event) => handleZoneChange(event.target.value)}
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
                setError('');
              }}
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Input
              label="Descuento ($)"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              prefix="$"
              value={discountAmount}
              onChange={(event) => {
                setDiscountAmount(event.target.value);
                setError('');
              }}
            />
            <Input
              label="Motivo del descuento (opcional)"
              placeholder="Ej. Rebaja acordada por WhatsApp"
              value={discountLabel}
              onChange={(event) => setDiscountLabel(event.target.value)}
            />
          </div>

          <Textarea
            label="Nota del pedido (opcional)"
            rows={2}
            placeholder="Detalles adicionales de la entrega o del cliente"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />

          <div className="space-y-1.5 rounded-xl border border-line bg-canvas/40 p-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Subtotal productos</span>
              <span className="font-medium tabular-nums text-ink">
                {formatCup(subtotal)}
              </span>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between gap-2 text-gain">
                <span>Descuento</span>
                <span className="font-medium tabular-nums">
                  −{formatCup(discount)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Envío</span>
              <span className="font-medium tabular-nums text-ink">
                {formatCup(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-line/70 pt-1.5 text-sm">
              <span className="font-semibold text-ink">Total a cobrar</span>
              <span className="font-semibold tabular-nums text-price">
                {formatCup(total)}
              </span>
            </div>
          </div>
        </section>

        <section className="space-y-3 border-t border-line/70 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <TbTruckDelivery size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Mensajero</h3>
              <p className="text-[11px] text-ink-muted">
                Opcional: asígnalo ahora para que el pedido quede en camino.
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Select
              label="Mensajero (opcional)"
              options={[
                { value: '', label: 'No asignar ahora' },
                ...messengers.map((messenger) => ({
                  value: messenger.documentId,
                  label: `${messenger.name}${
                    messenger.phone ? ` · ${messenger.phone}` : ''
                  }${messenger.blocked ? ' (bloqueado)' : ''}`,
                })),
              ]}
              value={messengerDocumentId}
              onChange={(event) => handleMessengerChange(event.target.value)}
            />
            {messengerDocumentId ? (
              <Input
                label="Tarifa del mensajero ($)"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                prefix="$"
                value={messengerFee}
                onChange={(event) => {
                  setMessengerFee(event.target.value);
                  setError('');
                }}
              />
            ) : null}
          </div>

          {messengerDocumentId ? (
            <p className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-[11px] leading-snug text-violet-800">
              {selectedMessenger?.phone
                ? `Teléfono: ${selectedMessenger.phone}. `
                : ''}
              El pedido se creará como <strong>En camino</strong> y el mensajero
              recibirá una notificación.
            </p>
          ) : (
            <p className="text-[11px] leading-snug text-ink-faint">
              Si no asignas mensajero, el pedido se creará como{' '}
              <strong>Confirmada</strong> y podrás asignarlo después desde
              Pedidos.
            </p>
          )}
        </section>

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
