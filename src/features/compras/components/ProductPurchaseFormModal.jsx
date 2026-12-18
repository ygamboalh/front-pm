import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TbInfoCircle } from 'react-icons/tb';
import { z } from 'zod';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { PURCHASE_TYPE_OPTIONS } from '@/shared/lib/constants';
import { getShoppingCode, normalizeShoppingType } from '../api';
import { useSaveShopping } from '../hooks';

const productPurchaseSchema = z.object({
  shoppingCreatedAt: z.string().min(1, 'Indica la fecha de la compra'),
  purchaseType: z.enum(['internet', 'local']).default('internet'),
});

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function getDefaults(shopping) {
  if (shopping) {
    return {
      shoppingCreatedAt: toDateInput(shopping.shoppingCreatedAt),
      purchaseType: normalizeShoppingType(shopping),
    };
  }

  return {
    shoppingCreatedAt: new Date().toISOString().slice(0, 10),
    purchaseType: 'internet',
  };
}

export default function ProductPurchaseFormModal({
  open,
  onClose,
  shopping = null,
  configuration = null,
}) {
  const isEditing = Boolean(shopping);
  const formId = useId();
  const saveShopping = useSaveShopping();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productPurchaseSchema),
    defaultValues: getDefaults(shopping),
  });

  const purchaseType = watch('purchaseType');

  useEffect(() => {
    if (open) reset(getDefaults(shopping));
  }, [open, shopping, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveShopping.mutateAsync({
        documentId: shopping?.documentId,
        oldId: shopping?.id,
        configuration,
        values: {
          ...values,
          sentBy: shopping?.sentBy || 'Avion',
          isProductPurchase: true,
        },
      });
      toast.success(isEditing ? 'Compra actualizada' : 'Compra creada');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar la compra'));
    }
  });

  const saving = isSubmitting || saveShopping.isPending;

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEditing ? 'Editar mi compra' : 'Nueva compra'}
      description={
        isEditing
          ? `Compra ${getShoppingCode(shopping)}`
          : 'Agrupa los productos comprados en un mismo momento para seguir su recuperación.'
      }
      size="sm"
      closeOnBackdrop={!saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEditing ? 'Guardar cambios' : 'Crear compra'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Fecha de la compra"
          type="date"
          error={errors.shoppingCreatedAt?.message}
          {...register('shoppingCreatedAt')}
        />
        <Select
          label="Tipo de compra"
          options={PURCHASE_TYPE_OPTIONS}
          error={errors.purchaseType?.message}
          {...register('purchaseType')}
        />

        <div className="rounded-lg border border-line bg-canvas/40 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            <TbInfoCircle size={20} aria-hidden="true" />
            {purchaseType === 'local' ? 'Compra local' : 'Compra por internet'}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {purchaseType === 'local'
              ? 'Los productos de esta compra solo llevan su costo individual, sin Zelle, libra ni el 12 %.'
              : 'Los productos de esta compra incluyen el 12 % y el envío por peso en su costo individual.'}
          </p>
        </div>
      </form>
    </Modal>
  );
}
