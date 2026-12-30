import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TbClock, TbInfoCircle, TbSettings, TbTruckDelivery } from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import ErrorState from '@/shared/components/ui/ErrorState';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatDateTime } from '@/shared/lib/formatters';
import { useConfiguration, useSaveConfiguration } from '../hooks';

const schema = z.object({
  usdPrice: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .min(0, 'No puede ser negativo'),
  poundPrice: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .min(0, 'No puede ser negativo'),
  gainPercentForBusiness: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo')
    .max(99, 'Máximo 99 %'),
  transferPercent: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo')
    .max(100, 'Máximo 100 %'),
  cardTax: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .min(0, 'No puede ser negativo')
    .max(100, 'Máximo 100 %'),
  gestorCommissionPercent: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .min(0, 'No puede ser negativo')
    .max(100, 'Máximo 100 %'),
  localDeliveryTax: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo'),
  localFarDeliveryTax: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo'),
  farDeliveryTax: z
    .number({ invalid_type_error: 'Introduce un número válido' })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo'),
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

const DEFAULT_VALUES = {
  usdPrice: 0,
  poundPrice: 0,
  gainPercentForBusiness: 0,
  transferPercent: 0,
  cardTax: 0,
  gestorCommissionPercent: 5,
  localDeliveryTax: 0,
  localFarDeliveryTax: 0,
  farDeliveryTax: 0,
  contactPhone: '',
  messengerPhone: '',
  generalMessage: '',
};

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

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-xl border border-line bg-canvas/30 p-4">
      <div className="flex items-start gap-2.5 border-b border-line/70 pb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-hover text-brand-300">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function ConfiguracionPage() {
  const configurationQuery = useConfiguration();
  const saveConfiguration = useSaveConfiguration();
  const configuration = configurationQuery.data ?? null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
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

  const actions = configuration?.updatedAt ? (
    <Badge variant="neutral">
      <TbClock size={20} aria-hidden="true" />
      Actualizado {formatDateTime(configuration.updatedAt)}
    </Badge>
  ) : (
    <Badge variant="warning">Sin configuración creada</Badge>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finanzas"
        title="Configuración"
        description="Precios de referencia y porcentajes usados en las operaciones."
        actions={actions}
      />

      {configurationQuery.isLoading ? (
        <Card className="space-y-4 p-5">
          <Skeleton className="h-5 w-56" />
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-line p-4">
              <Skeleton className="h-9 w-52" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-line p-4">
              <Skeleton className="h-9 w-52" />
              <div className="grid gap-3 sm:grid-cols-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          </div>
          <Skeleton className="h-10 w-40" />
        </Card>
      ) : configurationQuery.isError ? (
        <Card>
          <ErrorState error={configurationQuery.error} onRetry={configurationQuery.refetch} />
        </Card>
      ) : (
        <div className="space-y-4">
          {!configuration ? (
            <Card className="border-price/25 bg-price/10">
              <div className="flex items-start gap-3 px-5 py-4">
                <TbInfoCircle
                  size={27}
                  className="mt-0.5 shrink-0 text-price"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-price">
                    Todavía no existe una configuración
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-price/85">
                    Completa los precios y porcentajes y guarda: se creará el
                    primer registro del negocio.
                  </p>
                </div>
              </div>
            </Card>
          ) : null}

          <Card>
            <CardHeader
              title="Configuración del negocio"
              description="Valores de referencia que se usan en la tienda, los encargos y los cálculos de ganancia."
            />

            <form onSubmit={onSubmit} className="space-y-4 px-5 py-5" noValidate>
              <div className="grid items-start gap-4 xl:grid-cols-2">
                <FormSection
                  icon={TbSettings}
                  title="Precios y porcentajes"
                  description="Base para calcular precios de venta, ganancias y formas de pago."
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Precio del Zelle ($)"
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      tone="price"
                      prefix="$"
                      hint="Valor del dólar en moneda local"
                      error={errors.usdPrice?.message}
                      {...register('usdPrice', { valueAsNumber: true })}
                    />
                    <Input
                      label="Precio de la libra"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      tone="price"
                      prefix="$"
                      hint="Coste por libra de envío"
                      error={errors.poundPrice?.message}
                      {...register('poundPrice', { valueAsNumber: true })}
                    />
                    <Input
                      label="Margen del negocio (%)"
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      max="99"
                      tone="percent"
                      hint="Margen de referencia sobre el precio de venta"
                      error={errors.gainPercentForBusiness?.message}
                      {...register('gainPercentForBusiness', { valueAsNumber: true })}
                    />
                    <Input
                      label="Transferencias (%)"
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      max="100"
                      tone="percent"
                      hint="Porcentaje aceptado en transferencias"
                      error={errors.transferPercent?.message}
                      {...register('transferPercent', { valueAsNumber: true })}
                    />
                    <div className="sm:col-span-2">
                      <Input
                        label="Impuesto de tarjeta (%)"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        max="100"
                        tone="percent"
                        suffix="%"
                        hint="Se suma al precio de tienda en cada encargo"
                        error={errors.cardTax?.message}
                        {...register('cardTax', { valueAsNumber: true })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        label="Comisión de gestores (%)"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        tone="percent"
                        suffix="%"
                        hint="Porcentaje de la venta que gana el gestor, sin incluir envío. Por defecto 5 %."
                        error={errors.gestorCommissionPercent?.message}
                        {...register('gestorCommissionPercent', {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                  </div>
                </FormSection>

                <div className="space-y-4">
                  <FormSection
                    icon={TbTruckDelivery}
                    title="Mensajería a domicilio"
                    description="Importes que se cobran según la zona de entrega y contacto del mensajero."
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Mensajería local"
                        type="number"
                        inputMode="numeric"
                        step="1"
                        min="0"
                        tone="price"
                        prefix="$"
                        hint="Dentro del municipio"
                        error={errors.localDeliveryTax?.message}
                        {...register('localDeliveryTax', { valueAsNumber: true })}
                      />
                      <Input
                        label="Local alejada"
                        type="number"
                        inputMode="numeric"
                        step="1"
                        min="0"
                        tone="price"
                        prefix="$"
                        hint="Zonas alejadas"
                        error={errors.localFarDeliveryTax?.message}
                        {...register('localFarDeliveryTax', { valueAsNumber: true })}
                      />
                      <Input
                        label="Fuera del municipio"
                        type="number"
                        inputMode="numeric"
                        step="1"
                        min="0"
                        tone="price"
                        prefix="$"
                        hint="Otras zonas"
                        error={errors.farDeliveryTax?.message}
                        {...register('farDeliveryTax', { valueAsNumber: true })}
                      />
                      <div className="sm:col-span-3">
                        <Input
                          label="WhatsApp del mensajero"
                          inputMode="tel"
                          placeholder="5354805750"
                          hint="Opcional. El botón Enviar al mensajero abrirá el chat con este número y los datos del pedido."
                          error={errors.messengerPhone?.message}
                          {...register('messengerPhone')}
                        />
                      </div>
                    </div>
                  </FormSection>

                  <FormSection
                    icon={TbInfoCircle}
                    title="Tienda y aviso general"
                    description="Contacto de WhatsApp y mensaje visible para todos los clientes."
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="Número de WhatsApp"
                        inputMode="tel"
                        placeholder="5354805750"
                        hint="Incluye el código de país. Se usa en los botones de compra."
                        error={errors.contactPhone?.message}
                        {...register('contactPhone')}
                      />
                      <Input
                        label="Mensaje general"
                        placeholder="Ej. Rebajas del 20 % en calzado"
                        hint="Opcional. Se muestra en la tienda y en el panel."
                        error={errors.generalMessage?.message}
                        {...register('generalMessage')}
                      />
                    </div>
                  </FormSection>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  Los cambios se aplican a la tienda online y al panel administrativo.
                </p>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => reset(toFormValues(configuration))}
                    disabled={!isDirty || isSubmitting}
                  >
                    Descartar cambios
                  </Button>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    disabled={Boolean(configuration) && !isDirty}
                  >
                    {configuration ? 'Guardar cambios' : 'Crear configuración'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
