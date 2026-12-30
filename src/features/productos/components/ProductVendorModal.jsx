import { useEffect, useId, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TbArrowBackUp, TbUserCheck } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDate } from '@/shared/lib/formatters';
import { deliveredStatusVariant, productStatusLabel } from '@/shared/lib/status';
import { useAssignProductToVendor, useReturnProductFromVendor } from '../hooks';
import { useGestores } from '@/features/orders/hooks';

const schema = z
  .object({
    sellPrice: z
      .number({ invalid_type_error: 'Introduce un precio' })
      .int('Debe ser un número entero')
      .min(0, 'No puede ser negativo'),
    gestorMinPrice: z
      .number({ invalid_type_error: 'Introduce un precio mínimo' })
      .int('Debe ser un número entero')
      .min(0, 'No puede ser negativo'),
    gestorDocumentId: z.string().trim().min(1, 'Selecciona un gestor'),
    dateTakenByVendor: z.string().min(1, 'Indica la fecha de entrega'),
  })
  .refine((values) => values.gestorMinPrice <= values.sellPrice, {
    message: 'El precio mínimo no puede superar el precio de venta',
    path: ['gestorMinPrice'],
  });

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export default function ProductVendorModal({ open, onClose, product }) {
  const formId = useId();
  const assignProduct = useAssignProductToVendor();
  const returnProduct = useReturnProductFromVendor();
  const gestoresQuery = useGestores(open);
  const gestores = useMemo(
    () => gestoresQuery.data ?? [],
    [gestoresQuery.data],
  );
  const [returnDate, setReturnDate] = useState('');
  const [returnPrice, setReturnPrice] = useState('');
  const [returnError, setReturnError] = useState('');
  const currentVendor =
    product?.takenByVendor &&
    product.takenByVendor !== 'En stock' &&
    product.takenByVendor !== 'No asignado'
      ? product.takenByVendor
      : '';
  const currentGestor =
    gestores.find(
      (gestor) =>
        gestor.documentId === product?.gestorDocumentId ||
        (!product?.gestorDocumentId && gestor.name === currentVendor),
    ) || null;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      sellPrice: Number(product?.sellPrice) || 0,
      gestorMinPrice:
        Number(product?.gestorMinPrice) ||
        Number(product?.totalCost) ||
        Number(product?.sellPrice) ||
        0,
      gestorDocumentId: currentGestor?.documentId || '',
      dateTakenByVendor: toDateInput(product?.dateTakenByVendor) || toDateInput(new Date()),
    },
  });

  useEffect(() => {
    if (open) {
      const matched =
        gestores.find(
          (gestor) =>
            gestor.documentId === product?.gestorDocumentId ||
            (!product?.gestorDocumentId && gestor.name === currentVendor),
        ) || null;
      reset({
        sellPrice: Number(product?.sellPrice) || 0,
        gestorMinPrice:
          Number(product?.gestorMinPrice) ||
          Number(product?.totalCost) ||
          Number(product?.sellPrice) ||
          0,
        gestorDocumentId: matched?.documentId || '',
        dateTakenByVendor:
          toDateInput(product?.dateTakenByVendor) || toDateInput(new Date()),
      });
      setReturnDate(toDateInput(new Date()));
      setReturnPrice(String(Number(product?.sellPrice) || 0));
      setReturnError('');
    }
  }, [open, product, currentVendor, gestores, reset]);

  const watchedSellPrice = Number(watch('sellPrice')) || 0;
  const watchedMinPrice = Number(watch('gestorMinPrice')) || 0;
  const watchedGestorId = watch('gestorDocumentId');
  const selectedGestor = gestores.find(
    (gestor) => gestor.documentId === watchedGestorId,
  );

  const onSubmit = handleSubmit(async (values) => {
    const gestor = gestores.find(
      (item) => item.documentId === values.gestorDocumentId,
    );
    if (!gestor) {
      toast.error('Selecciona un gestor de venta');
      return;
    }

    try {
      await assignProduct.mutateAsync({
        documentId: product.documentId,
        values: {
          sellPrice: values.sellPrice,
          gestorMinPrice: values.gestorMinPrice,
          gestorDocumentId: gestor.documentId,
          gestorName: gestor.name,
          gestorPhone: gestor.phone || '',
          takenByVendor: gestor.name,
          dateTakenByVendor: values.dateTakenByVendor,
        },
        current: product,
      });
      toast.success(`Producto asignado a ${gestor.name}`);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo asignar el producto'));
    }
  });

  const handleReturn = async () => {
    const price = Number(returnPrice);

    if (!returnDate) {
      setReturnError('Indica la fecha de devolución');
      return;
    }

    if (!Number.isInteger(price) || price < 0) {
      setReturnError('Indica un precio válido (entero y no negativo)');
      return;
    }

    setReturnError('');

    try {
      await returnProduct.mutateAsync({
        documentId: product.documentId,
        values: { dateReturnedFromVendor: returnDate, sellPrice: price },
        current: product,
      });
      toast.success('Producto devuelto a la tienda');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo devolver el producto'));
    }
  };

  if (!product) return null;

  const saving = isSubmitting || assignProduct.isPending;
  const returning = returnProduct.isPending;
  const busy = saving || returning;
  const thumbnail = resolveMediaThumbnail(product.productImage, 'thumbnail');

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title="Entregar a gestor de venta"
      description={
        currentVendor
          ? `${currentVendor} tiene el producto. Puedes reasignarlo o registrar su devolución.`
          : 'El producto saldrá de tu stock y quedará en manos del gestor.'
      }
      size="md"
      closeOnBackdrop={!busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving} disabled={returning}>
            <TbUserCheck size={24} /> Asignar gestor
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas/40 p-3">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={product.productDescription || 'Producto'}
              className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-line"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">
              {product.productDescription || 'Producto'}
            </p>
            <p className="flex items-center gap-1 text-xs text-ink-muted">
              <CategoryIcon category={product.category} size={18} />
              <span className="truncate">
                {product.category || 'Sin categoría'} · {product.shopName || 'Sin tienda'}
              </span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge variant={deliveredStatusVariant(product.deliveredStatus)}>
                {productStatusLabel(product.deliveredStatus)}
              </Badge>
              <Badge variant="price">Precio {formatCup(product.sellPrice)}</Badge>
              <Badge variant="neutral">Alta {formatDate(product.productCreatedAt)}</Badge>
            </div>
          </div>
        </div>

        <form id={formId} onSubmit={onSubmit} className="space-y-3" noValidate>
          <Select
            label="Gestor de venta"
            options={[
              { value: '', label: 'Selecciona un gestor' },
              ...gestores.map((gestor) => ({
                value: gestor.documentId,
                label: `${gestor.name}${
                  gestor.phone ? ` · ${gestor.phone}` : ''
                }${gestor.blocked ? ' (bloqueado)' : ''}`,
              })),
            ]}
            value={watchedGestorId || ''}
            error={errors.gestorDocumentId?.message}
            {...register('gestorDocumentId')}
          />
          {gestores.length === 0 && !gestoresQuery.isLoading ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-800">
              No hay gestores de venta creados. Créalos en{' '}
              <strong>Operaciones → Gestores de venta</strong>.
            </p>
          ) : null}
          {selectedGestor?.phone ? (
            <p className="rounded-lg bg-canvas/40 px-3 py-2 text-[11px] text-ink-muted">
              Teléfono del gestor:{' '}
              <span className="font-medium text-ink">{selectedGestor.phone}</span>
            </p>
          ) : null}
          <Input
            label="Precio de venta al público ($)"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            tone="price"
            prefix="$"
            hint="Precio fijo. El gestor no puede cambiarlo."
            error={errors.sellPrice?.message}
            {...register('sellPrice', { valueAsNumber: true })}
          />
          <Input
            label="Precio mínimo para el negocio ($)"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            tone="price"
            prefix="$"
            hint="Lo que el gestor debe entregarte al vender."
            error={errors.gestorMinPrice?.message}
            {...register('gestorMinPrice', { valueAsNumber: true })}
          />
          <div className="flex items-center justify-between rounded-xl border border-gain/25 bg-gain/10 px-3 py-2 text-xs">
            <span className="font-medium text-ink-soft">Ganancia del gestor</span>
            <span
              className={`font-semibold tabular-nums ${
                watchedSellPrice - watchedMinPrice >= 0
                  ? 'text-gain'
                  : 'text-danger'
              }`}
            >
              {formatCup(watchedSellPrice - watchedMinPrice)}
            </span>
          </div>
          <Input
            label="Fecha de entrega al gestor"
            type="date"
            error={errors.dateTakenByVendor?.message}
            {...register('dateTakenByVendor')}
          />
        </form>

        {currentVendor ? (
          <div className="space-y-3 rounded-xl border border-price/25 bg-price/10 p-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-price">
                <TbArrowBackUp size={21} aria-hidden="true" /> Devolución del gestor
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                Registra cuándo devuelve el producto y ajusta el precio de venta si es
                necesario. Volverá a quedar <span className="text-ink-soft">En stock</span>.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                id="vendor-return-date"
                label="Fecha de devolución"
                type="date"
                value={returnDate}
                onChange={(event) => {
                  setReturnDate(event.target.value);
                  setReturnError('');
                }}
              />
              <Input
                id="vendor-return-price"
                label="Precio de venta ($)"
                type="number"
                inputMode="numeric"
                step="1"
                min="0"
                tone="price"
                prefix="$"
                value={returnPrice}
                onChange={(event) => {
                  setReturnPrice(event.target.value);
                  setReturnError('');
                }}
              />
            </div>

            {returnError ? (
              <p className="text-xs font-medium text-danger">{returnError}</p>
            ) : (
              <p className="text-[10px] text-ink-muted">
                El precio actual del producto es {formatCup(product.sellPrice)}.
              </p>
            )}

            <Button
              type="button"
              variant="warning"
              onClick={handleReturn}
              loading={returning}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              <TbArrowBackUp size={24} /> Devolver a tienda
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
