import { useEffect, useMemo, useState } from 'react';
import { TbCheck, TbShoppingBag } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Textarea from '@/shared/components/ui/Textarea';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useCreateCartOrder, useMyOrders } from '@/features/orders/hooks';
import { useCartStore } from './store';
import { computeCartTotals } from './totals';
import { resolveStoreImage } from '@/features/tienda-online/api';

export default function CheckoutModal({
  open,
  onClose,
  user,
  deliveryOptions = [],
  onSuccess,
}) {
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);
  const createOrder = useCreateCartOrder();
  const myOrdersQuery = useMyOrders(Boolean(open) && Boolean(user));
  const clearSession = useAuthStore((state) => state.clearSession);

  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [zone, setZone] = useState('local');
  const [error, setError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!open) return;

    setPhone(user?.clientPhoneNumber || '');
    setAddress('');
    setZone(deliveryOptions[0]?.value || 'local');
    setError('');
    setAddressError('');
    setCreated(null);
    // Solo se reinicia al abrir; las opciones cambian junto con la tienda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const selectedZone = deliveryOptions.find((option) => option.value === zone);
  const totals = useMemo(
    () =>
      computeCartTotals({
        items,
        user,
        myOrders: myOrdersQuery.data ?? [],
        deliveryTax: selectedZone?.amount ?? 0,
      }),
    [items, user, myOrdersQuery.data, selectedZone],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '');

    if (digits.length < 6) {
      setError('Escribe un teléfono válido');
      return;
    }

    if (address.trim().length < 5) {
      setAddressError('Escribe la dirección de entrega');
      return;
    }

    setError('');
    setAddressError('');

    try {
      const order = await createOrder.mutateAsync({
        items: items.map((item) => ({
          unitIds: item.unitIds,
          quantity: item.quantity,
        })),
        phone: phone.trim(),
        deliveryAddress: address.trim(),
        deliveryZone: zone,
      });

      setCreated(order);
      clearCart();
      onSuccess?.(order);
      toast.success('Pedido enviado');
    } catch (requestError) {
      const status = requestError?.response?.status;

      if (status === 401 || status === 403) {
        clearSession();
        setError('Tu sesión expiró. Inicia sesión de nuevo para comprar.');
        return;
      }

      setError(
        getApiErrorMessage(requestError, 'No se pudo crear el pedido'),
      );
    }
  };

  const orderItems = created?.items ?? [];

  return (
    <Modal
      open={open}
      onClose={createOrder.isPending ? undefined : onClose}
      title={created ? 'Pedido enviado' : 'Finalizar compra'}
      description={
        created
          ? 'El pedido quedó registrado.'
          : 'Revisa tu pedido y confirma la entrega.'
      }
      variant="light"
      size="md"
      closeOnBackdrop={!createOrder.isPending}
      footer={
        created ? (
          <Button onClick={onClose}>Volver a la tienda</Button>
        ) : (
          <>
            <Button
              variant="secondary-light"
              onClick={onClose}
              disabled={createOrder.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="store-cart-checkout"
              loading={createOrder.isPending}
              disabled={items.length === 0}
            >
              <TbShoppingBag size={20} /> Confirmar compra
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <TbCheck size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-store-ink">
                Pedido {created.code}
              </p>
              <p className="text-[11px] font-medium text-store-danger">
                Los productos quedan apartados 12 horas. Revisa tu perfil para
                ver el estado de tu pedido.
              </p>
            </div>
          </div>

          <dl className="divide-y divide-store-line rounded-2xl border border-store-line bg-store-soft/50 px-3 text-xs">
            {orderItems.length > 0 ? (
              orderItems.map((item) => (
                <div
                  key={`${item.productDocumentId}-${item.productName}`}
                  className="flex justify-between gap-3 py-2"
                >
                  <dt className="min-w-0 text-store-ink-muted">
                    <span className="line-clamp-2 text-store-ink">
                      {item.productName}
                    </span>
                    <span className="block text-[10px] text-store-ink-faint">
                      {formatNumber(item.quantity)} ×{' '}
                      {formatCup(item.price)}
                    </span>
                  </dt>
                  <dd className="shrink-0 font-medium tabular-nums text-store-ink">
                    {formatCup(item.price * item.quantity)}
                  </dd>
                </div>
              ))
            ) : (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Producto</dt>
                <dd className="max-w-[65%] text-right font-medium text-store-ink">
                  {created.productName}
                </dd>
              </div>
            )}

            {Number(created.discountAmount) > 0 ? (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Descuentos</dt>
                <dd className="font-semibold tabular-nums text-store-gain">
                  -{formatCup(created.discountAmount)}
                </dd>
              </div>
            ) : null}

            {Number(created.deliveryTax) > 0 ? (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Envío</dt>
                <dd className="tabular-nums text-store-ink">
                  {formatCup(created.deliveryTax)}
                </dd>
              </div>
            ) : null}

            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Total a pagar</dt>
              <dd className="font-semibold tabular-nums text-store-price">
                {formatCup(created.total ?? created.productPrice)}
              </dd>
            </div>

            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Estado</dt>
              <dd className="font-medium text-store-ink">{created.status}</dd>
            </div>

            {created.deliveryAddress ? (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Dirección</dt>
                <dd className="max-w-[65%] text-right font-medium text-store-ink">
                  {created.deliveryAddress}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : (
        <form
          id="store-cart-checkout"
          onSubmit={handleSubmit}
          className="space-y-3"
          noValidate
        >
          <ul className="space-y-1.5 rounded-2xl border border-store-line bg-store-soft/50 p-2.5">
            {items.map((item) => {
              const image = resolveStoreImage(item.image);

              return (
                <li
                  key={item.key}
                  className="flex items-center gap-2 text-[11px]"
                >
                  <span className="flex h-9 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-store-surface">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <TbShoppingBag
                        size={14}
                        className="text-store-ink-faint"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 font-medium text-store-ink">
                      {item.description}
                    </span>
                    <span className="block text-[10px] text-store-ink-faint">
                      {formatNumber(item.quantity)}{' '}
                      {item.quantity === 1 ? 'unidad' : 'unidades'}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>

          <Input
            label="Teléfono de contacto"
            variant="light"
            inputMode="tel"
            placeholder="5354805750"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setError('');
            }}
            error={error || undefined}
          />

          <Textarea
            label="Dirección de entrega"
            variant="light"
            rows={2}
            placeholder="Calle, número, entre calles y referencia"
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setAddressError('');
            }}
            error={addressError || undefined}
          />

          <Select
            label="Zona de entrega"
            variant="light"
            value={zone}
            onChange={(event) => setZone(event.target.value)}
            options={deliveryOptions.map((option) => ({
              value: option.value,
              label:
                totals.requiresShipping && option.amount > 0
                  ? `${option.label} · ${formatCup(option.amount)}`
                  : option.label,
            }))}
            hint={
              items.length > 0 && !totals.requiresShipping
                ? 'Mensajería gratis para todos los productos del pedido.'
                : 'El envío se cobra una sola vez por pedido.'
            }
          />

          <dl className="divide-y divide-store-line rounded-2xl border border-store-line bg-store-soft/50 px-3 text-xs">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Subtotal</dt>
              <dd className="font-medium tabular-nums text-store-ink">
                {formatCup(totals.baseTotal)}
              </dd>
            </div>
            {totals.discountTotal > 0 ? (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Descuento total</dt>
                <dd className="font-medium tabular-nums text-store-gain">
                  -{formatCup(totals.discountTotal)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Envío</dt>
              <dd className="font-medium tabular-nums text-store-ink">
                {totals.deliveryTax > 0
                  ? formatCup(totals.deliveryTax)
                  : 'Gratis'}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="font-semibold text-store-ink">Total a pagar</dt>
              <dd className="text-sm font-semibold tabular-nums text-store-price">
                {formatCup(totals.total)}
              </dd>
            </div>
          </dl>

          <p className="text-[10px] font-medium leading-relaxed text-store-danger">
            Al confirmar, tus productos se apartan por 12 horas. Revisa tu
            perfil para ver el estado de tu pedido.
          </p>
        </form>
      )}
    </Modal>
  );
}
