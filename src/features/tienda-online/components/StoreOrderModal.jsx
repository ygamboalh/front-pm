import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TbAlertTriangle, TbCheck, TbShoppingBag } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Textarea from '@/shared/components/ui/Textarea';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import { useCreateOrder, useMyOrders } from '@/features/orders/hooks';
import { useAuthStore } from '@/features/auth/store/authStore';
import { resolveStoreImage } from '../api';

export default function StoreOrderModal({ open, onClose, product, user, onCreated, deliveryTax = 0 }) {
  const createOrder = useCreateOrder();
  const myOrdersQuery = useMyOrders(Boolean(open));
  const navigate = useNavigate();
  const clearSession = useAuthStore((state) => state.clearSession);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!open) return;

    setPhone(user?.clientPhoneNumber || '');
    setAddress('');
    setError('');
    setAddressError('');
    setSessionExpired(false);
    setCreated(null);
  }, [open, user]);

  if (!product) return null;

  const image = resolveStoreImage(product.image || product.imageThumb);
  const activeDiscountedOrder = (myOrdersQuery.data ?? []).some(
    (order) =>
      ['Pendiente', 'Confirmada', 'En camino'].includes(order.status) &&
      Number(order.discountPercent) > 0,
  );
  const clientDiscount = [
    {
      percent: Number(user?.firstDiscount) || 0,
      label: 'Descuento primera compra',
    },
    {
      percent: Number(user?.bronceDiscount) || 0,
      label: 'Descuento Bronce',
    },
    {
      percent: Number(user?.silverDiscount) || 0,
      label: 'Descuento Plata',
    },
    {
      percent: Number(user?.goldDiscount) || 0,
      label: 'Descuento Oro',
    },
  ].reduce(
    (best, option) => (option.percent > best.percent ? option : best),
    { percent: 0, label: '' },
  );
  const discountPercent =
    clientDiscount.percent > 0 && !activeDiscountedOrder
      ? clientDiscount.percent
      : 0;
  const discountLabel = clientDiscount.label;
  const basePrice = Number(product.price) || 0;
  const referencePrice = Number(product.outPrice) || 0;
  const hasReference = referencePrice > basePrice && basePrice > 0;
  const referenceSavings = hasReference ? referencePrice - basePrice : 0;
  const productDiscountPercent = Number(product.discountPercent) || 0;
  const productDiscountAmount = Math.round(
    (basePrice * productDiscountPercent) / 100,
  );
  const priceAfterProductDiscount = Math.max(
    0,
    basePrice - productDiscountAmount,
  );
  const discountAmount = Math.round(
    (priceAfterProductDiscount * discountPercent) / 100,
  );
  const finalPrice = Math.max(0, priceAfterProductDiscount - discountAmount);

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
        productDocumentId: product.id,
        phone: phone.trim(),
        deliveryAddress: address.trim(),
      });

      setCreated(order);
      onCreated?.(order);
      toast.success('Solicitud de compra enviada');
    } catch (requestError) {
      const status = requestError?.response?.status;

      if (status === 401 || status === 403) {
        clearSession();
        setSessionExpired(true);
        setError('Tu sesión expiró. Inicia sesión de nuevo para comprar.');
        return;
      }

      setError(
        getApiErrorMessage(requestError, 'No se pudo crear la solicitud'),
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={createOrder.isPending ? undefined : onClose}
      title={created ? 'Producto reservado con éxito' : 'Entrega a domicilio'}
      description={
        created
          ? 'El pedido quedó registrado.'
          : 'El artículo quedará reservado por 12 horas.'
      }
      variant="light"
      size="md"
      closeOnBackdrop={!createOrder.isPending}
      footer={
        created ? (
          <Button onClick={onClose}>Volver a la tienda</Button>
        ) : sessionExpired ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                onClose?.();
                navigate('/login');
              }}
            >
              Iniciar sesión
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={createOrder.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="store-order-form"
              loading={createOrder.isPending}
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
              <p className="text-[11px] text-store-ink-muted">
                La compra será entregada en la dirección que pusiste. Si hay
                algún problema escribiremos por WhatsApp
              </p>
            </div>
          </div>

          <dl className="divide-y divide-store-line rounded-2xl border border-store-line bg-store-soft/50 px-3 text-xs">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Producto</dt>
              <dd className="max-w-[65%] text-right font-medium text-store-ink">
                {created.productName}
              </dd>
            </div>
            {created.discountPercent > 0 || created.discountAmount > 0 ? (
              <>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-store-ink-muted">Precio base</dt>
                  <dd className="tabular-nums text-store-ink-soft">
                    {formatCup(created.basePrice)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-store-ink-muted">
                    {created.discountLabel || 'Descuento'}
                    {created.discountPercent > 0
                      ? ` (${created.discountPercent}%)`
                      : ''}
                  </dt>
                  <dd className="font-semibold tabular-nums text-store-gain">
                    -{formatCup(created.discountAmount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-store-ink-muted">Total a pagar</dt>
                  <dd className="font-semibold tabular-nums text-store-price">
                    {formatCup(created.productPrice)}
                  </dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-store-ink-muted">Precio</dt>
                <dd className="font-semibold tabular-nums text-store-price">
                  {formatCup(created.productPrice)}
                </dd>
              </div>
            )}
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

          <p className="text-[11px] leading-relaxed text-store-ink-muted">
            Puedes seguir el estado desde <strong>Perfil → Mis pedidos</strong>.
          </p>
        </div>
      ) : (
        <form
          id="store-order-form"
          onSubmit={handleSubmit}
          className="space-y-3"
          noValidate
        >
          <div className="flex gap-3 rounded-2xl border border-store-line bg-store-soft/50 p-2.5">
            <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-store-surface">
              {image ? (
                <img
                  src={image}
                  alt={product.description}
                  className="h-full w-full object-cover"
                />
              ) : (
                <TbShoppingBag
                  size={26}
                  className="text-store-ink-faint"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-semibold text-store-ink">
                {product.description}
              </p>
              <p className="mt-0.5 text-[10px] text-store-ink-muted">
                {product.category}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                {hasReference ? (
                  <span className="text-[11px] text-store-ink-faint line-through">
                    {formatCup(referencePrice)}
                  </span>
                ) : productDiscountPercent > 0 || discountPercent > 0 ? (
                  <span className="text-[11px] text-store-ink-faint line-through">
                    {formatCup(basePrice)}
                  </span>
                ) : null}
                <p className="text-base font-semibold tabular-nums text-store-price">
                  {formatCup(finalPrice)}
                </p>
              </div>
              {hasReference ? (
                <p className="mt-0.5 text-[10px] font-semibold text-store-gain">
                  P. local · Ahorras {formatCup(referenceSavings)}
                </p>
              ) : null}
              {productDiscountPercent > 0 ? (
                <p className="mt-0.5 text-[10px] font-semibold text-store-gain">
                  Descuento producto {productDiscountPercent}%: -
                  {formatCup(productDiscountAmount)}
                </p>
              ) : null}
              {discountPercent > 0 ? (
                <p className="mt-0.5 text-[10px] font-semibold text-store-gain">
                  {discountLabel} {discountPercent}%: -
                  {formatCup(discountAmount)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-rose-700">
            <TbAlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-[11px] font-semibold leading-relaxed">
              Usted debe pagar por la mensajería local
              {deliveryTax > 0 ? ` (${formatCup(deliveryTax)})` : ''} aunque no
              acepte el producto.
            </p>
          </div>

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

          <p className="text-[10px] font-medium leading-relaxed text-store-danger">
            Al confirmar, el producto se reserva por 12 horas. Revisa tu perfil
            para ver el estado de tu pedido.
          </p>
        </form>
      )}
    </Modal>
  );
}
