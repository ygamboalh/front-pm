import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Textarea from '@/shared/components/ui/Textarea';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import {
  useConfiguration,
  useSaveConfiguration,
} from '@/features/configuracion/hooks';

const numberField = z
  .number({ invalid_type_error: 'Introduce un número válido' })
  .min(0, 'No puede ser negativo');

const integerField = z
  .number({ invalid_type_error: 'Introduce un número válido' })
  .int('Debe ser un número entero')
  .min(0, 'No puede ser negativo');

const schema = z.object({
  usdPrice: integerField,
  poundPrice: numberField,
  gainPercentForBusiness: integerField.max(99, 'Máximo 99 %'),
  transferPercent: integerField.max(100, 'Máximo 100 %'),
  cardTax: numberField.max(100, 'Máximo 100 %'),
  gestorCommissionPercent: numberField.max(100, 'Máximo 100 %'),
  localDeliveryTax: integerField,
  localFarDeliveryTax: integerField,
  farDeliveryTax: integerField,
  contactPhone: z
    .string()
    .trim()
    .min(1, 'Indica el número de WhatsApp')
    .max(25, 'Máximo 25 caracteres')
    .regex(/^[0-9+\s()-]*$/, 'Solo números, espacios y el signo +'),
  messengerPhone: z
    .string()
    .trim()
    .max(25, 'Máximo 25 caracteres')
    .regex(/^[0-9+\s()-]*$/, 'Solo números, espacios y el signo +'),
  generalMessage: z
    .string()
    .trim()
    .max(255, 'Máximo 255 caracteres')
    .optional(),
});

function toFormValues(configuration) {
  return {
    usdPrice: configuration?.usdPrice ?? 0,
    poundPrice: configuration?.poundPrice ?? 0,
    gainPercentForBusiness: configuration?.gainPercentForBusiness ?? 0,
    transferPercent: configuration?.transferPercent ?? 0,
    cardTax: configuration?.cardTax ?? 0,
    gestorCommissionPercent:
      configuration?.gestorCommissionPercent ?? 5,
    localDeliveryTax: configuration?.localDeliveryTax ?? 0,
    localFarDeliveryTax: configuration?.localFarDeliveryTax ?? 0,
    farDeliveryTax: configuration?.farDeliveryTax ?? 0,
    contactPhone: configuration?.contactPhone ?? '',
    messengerPhone: configuration?.messengerPhone ?? '',
    generalMessage: configuration?.generalMessage ?? '',
  };
}

export default function StoreAdminSettings() {
  const configurationQuery = useConfiguration();
  const saveConfiguration = useSaveConfiguration();
  const configuration = configurationQuery.data ?? null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(null),
  });

  useEffect(() => {
    if (configurationQuery.data) {
      reset(toFormValues(configurationQuery.data));
    }
  }, [configurationQuery.data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveConfiguration.mutateAsync({
        documentId: configuration?.documentId,
        values,
        current: configuration,
      });
      toast.success('Configuración guardada');
      reset(values);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar la configuración'));
    }
  });

  if (configurationQuery.isLoading) {
    return (
      <div className="space-y-3 rounded-2xl border border-store-line bg-store-surface p-4">
        <Skeleton light className="h-4 w-40" />
        <Skeleton light className="h-11 w-full" />
        <Skeleton light className="h-11 w-full" />
        <Skeleton light className="h-11 w-full" />
      </div>
    );
  }

  if (configurationQuery.isError) {
    return (
      <div className="rounded-2xl border border-store-line bg-store-surface p-4 text-center">
        <p className="text-sm font-medium text-store-ink">
          No se pudo cargar la configuración
        </p>
        <Button
          variant="secondary-light"
          className="mt-3"
          onClick={() => configurationQuery.refetch()}
        >
          Reintentar
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <section className="rounded-2xl border border-store-line bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Precios</h2>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <Input
            label="Precio del Zelle ($)"
            variant="light"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            tone="price"
            prefix="$"
            error={errors.usdPrice?.message}
            {...register('usdPrice', { valueAsNumber: true })}
          />
          <Input
            label="Precio de la libra"
            variant="light"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            tone="price"
            prefix="$"
            error={errors.poundPrice?.message}
            {...register('poundPrice', { valueAsNumber: true })}
          />
          <Input
            label="Margen (%)"
            variant="light"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            max="99"
            error={errors.gainPercentForBusiness?.message}
            {...register('gainPercentForBusiness', { valueAsNumber: true })}
          />
          <Input
            label="Transferencias (%)"
            variant="light"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            max="100"
            error={errors.transferPercent?.message}
            {...register('transferPercent', { valueAsNumber: true })}
          />
          <Input
            label="Impuesto tarjeta (%)"
            variant="light"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            max="100"
            error={errors.cardTax?.message}
            {...register('cardTax', { valueAsNumber: true })}
          />
          <div className="col-span-2">
            <Input
              label="Comisión gestores (%)"
              variant="light"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              max="100"
              hint="Porcentaje de la venta que gana el gestor, sin envío. Por defecto 5 %."
              error={errors.gestorCommissionPercent?.message}
              {...register('gestorCommissionPercent', { valueAsNumber: true })}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-store-line bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Mensajería</h2>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <Input
            label="Local"
            variant="light"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            tone="price"
            prefix="$"
            error={errors.localDeliveryTax?.message}
            {...register('localDeliveryTax', { valueAsNumber: true })}
          />
          <Input
            label="Local alejada"
            variant="light"
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            tone="price"
            prefix="$"
            error={errors.localFarDeliveryTax?.message}
            {...register('localFarDeliveryTax', { valueAsNumber: true })}
          />
          <div className="col-span-2">
            <Input
              label="Fuera del municipio"
              variant="light"
              type="number"
              inputMode="numeric"
              step="1"
              min="0"
              tone="price"
              prefix="$"
              error={errors.farDeliveryTax?.message}
              {...register('farDeliveryTax', { valueAsNumber: true })}
            />
          </div>
          <div className="col-span-2">
            <Input
              label="WhatsApp del mensajero"
              variant="light"
              inputMode="tel"
              placeholder="5354805750"
              hint="Opcional. Se usa en el botón Enviar al mensajero."
              error={errors.messengerPhone?.message}
              {...register('messengerPhone')}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-store-line bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Tienda</h2>
        <div className="mt-2 space-y-3">
          <Input
            label="Número de WhatsApp"
            variant="light"
            inputMode="tel"
            placeholder="5354805750"
            hint="Se usa en los botones de compra de la tienda."
            error={errors.contactPhone?.message}
            {...register('contactPhone')}
          />
          <Textarea
            label="Mensaje general"
            variant="light"
            rows={3}
            placeholder="Ej. Rebajas del 20 % hasta el domingo."
            hint="Puede quedar vacío. Se muestra como aviso en la tienda y en el panel."
            error={errors.generalMessage?.message}
            {...register('generalMessage')}
          />
        </div>
      </section>

      <Button type="submit" loading={isSubmitting} className="w-full">
        Guardar configuración
      </Button>
    </form>
  );
}
