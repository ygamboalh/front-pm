import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TbCheck, TbClock, TbPackage } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Textarea from '@/shared/components/ui/Textarea';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { useReserveProduct } from '@/features/orders/hooks';
import { useAuthStore } from '@/features/auth/store/authStore';
import { resolveStoreImage } from '../api';

export default function StoreReserveModal({
  open,
  onClose,
  product,
  user,
  onReserved,
}) {
  const reserveProduct = useReserveProduct();
  const navigate = useNavigate();
  const clearSession = useAuthStore((state) => state.clearSession);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!open) return;

    setPhone(user?.clientPhoneNumber || '');
    setAddress('');
    setError('');
    setSessionExpired(false);
    setCreated(null);
  }, [open, user]);

  if (!product) return null;

  const image = resolveStoreImage(product.image || product.imageThumb);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '');

    if (digits.length < 6) {
      setError('Escribe un teléfono válido');
      return;
    }

    setError('');

    try {
      const order = await reserveProduct.mutateAsync({
        productDocumentId: product.id,
        phone: phone.trim(),
        deliveryAddress: address.trim(),
      });

      setCreated(order);
      onReserved?.(order);
      toast.success('Reserva enviada');
    } catch (requestError) {
      const status = requestError?.response?.status;

      if (status === 401 || status === 403) {
        clearSession();
        setSessionExpired(true);
        setError('Tu sesión expiró. Inicia sesión de nuevo para reservar.');
        return;
      }

      setError(
        getApiErrorMessage(requestError, 'No se pudo crear la reserva'),
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={reserveProduct.isPending ? undefined : onClose}
      title={created ? 'Producto reservado con éxito' : 'Reservar producto'}
      description={
        created
          ? 'El artículo quedó reservado y el administrador ya puede ver tu solicitud.'
          : 'El producto todavía está en camino. Reserva tu unidad y te avisamos cuando llegue.'
      }
      variant="light"
      size="md"
      closeOnBackdrop={!reserveProduct.isPending}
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
              disabled={reserveProduct.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="store-reserve-form"
              loading={reserveProduct.isPending}
            >
              <TbClock size={19} /> Confirmar reserva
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
                Reserva {created.code}
              </p>
              <p className="text-[11px] text-store-ink-muted">
                El producto está en camino. Te avisaremos cuando llegue para
                confirmar el precio y la entrega.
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
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-store-ink-muted">Precio</dt>
              <dd className="font-medium text-store-ink">Por determinar</dd>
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

          <p className="text-[11px] leading-relaxed text-store-ink-muted">
            Puedes seguir el estado desde <strong>Perfil → Mis pedidos</strong>.
          </p>
        </div>
      ) : (
        <form
          id="store-reserve-form"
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
                <TbPackage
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
              <p className="mt-1 text-sm font-semibold text-store-ink">
                Precio: por determinar
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800">
            <TbClock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-[11px] font-medium leading-relaxed">
              El producto está en camino. El precio se confirmará cuando llegue
              a la tienda.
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
            label="Dirección de entrega (opcional)"
            variant="light"
            rows={2}
            placeholder="Calle, número, entre calles y referencia"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />

          <p className="text-[10px] leading-relaxed text-store-ink-faint">
            Al confirmar, guardamos tu reserva y el producto queda apartado para
            ti.
          </p>
        </form>
      )}
    </Modal>
  );
}
