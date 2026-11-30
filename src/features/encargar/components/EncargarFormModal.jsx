import { useEffect, useId, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  TbAlertTriangle,
  TbLink,
  TbPhoto,
  TbSparkles,
  TbUpload,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import { SENT_BY_LABELS, SENT_BY_OPTIONS } from '@/shared/lib/constants';
import { useConfiguration } from '@/features/configuracion/hooks';
import {
  ENCARGAR_DEFAULT_DELIVERY_DAYS,
  fetchLinkPreview,
  normalizeShopName,
  suggestedEncargarPrice,
} from '../api';
import { ENCARGAR_CATEGORY_OPTIONS, ENCARGAR_SHOP_OPTIONS, resolveShopSelection } from '../constants';
import { encargarSchema } from '../schema';
import { useSaveEncargar } from '../hooks';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const SENT_OPTIONS = SENT_BY_OPTIONS.map((value) => ({
  value,
  label: SENT_BY_LABELS[value] || value,
}));
const SHOP_OPTIONS = ENCARGAR_SHOP_OPTIONS.map((value) => ({
  value,
  label: value,
}));
const CATEGORY_OPTIONS = ENCARGAR_CATEGORY_OPTIONS.map((value) => ({
  value,
  label: value,
}));

function getDefaults(current) {
  if (current) {
    return {
      productLink: current.productLink ?? '',
      productName: current.productName ?? '',
      category: ENCARGAR_CATEGORY_OPTIONS.includes(current.category)
        ? current.category
        : ENCARGAR_CATEGORY_OPTIONS[0],
      ...resolveShopSelection(current.shopName),
      productDescription: current.productDescription ?? '',
      shopPrice: Number(current.shopPrice) || 0,
      weight: Number(current.weight) || 0,
      sentBy: SENT_BY_OPTIONS.includes(current.sentBy) ? current.sentBy : 'Avion',
      finalPrice: Number(current.finalPrice) || 0,
      deliveredTime:
        Number(current.deliveredTime) || ENCARGAR_DEFAULT_DELIVERY_DAYS,
      isActive: current.isActive !== false,
    };
  }

  return {
    productLink: '',
    productName: '',
    category: ENCARGAR_CATEGORY_OPTIONS[0],
    ...resolveShopSelection(''),
    productDescription: '',
    shopPrice: 0,
    weight: 1,
    sentBy: 'Avion',
    finalPrice: 0,
    deliveredTime: ENCARGAR_DEFAULT_DELIVERY_DAYS,
    isActive: true,
  };
}

export default function EncargarFormModal({ open, onClose, encargar }) {
  const isEditing = Boolean(encargar);
  const formId = useId();
  const saveEncargar = useSaveEncargar();
  const configurationQuery = useConfiguration();
  const configuration = configurationQuery.data ?? null;

  const [analyzing, setAnalyzing] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [importedMedia, setImportedMedia] = useState(null);
  const [remoteImage, setRemoteImage] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const [finalPriceTouched, setFinalPriceTouched] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(encargarSchema),
    defaultValues: getDefaults(encargar),
  });

  const shopPrice = watch('shopPrice');
  const weight = watch('weight');
  const shopSelect = watch('shopSelect');

  const applyShopName = (name) => {
    const { shopSelect: selected, customShopName } =
      resolveShopSelection(name);
    setValue('shopSelect', selected, { shouldValidate: true });
    setValue('customShopName', customShopName, { shouldValidate: true });
  };

  const suggestedPrice = useMemo(
    () => suggestedEncargarPrice({ shopPrice, weight }, configuration),
    [shopPrice, weight, configuration],
  );

  const existingMedia = encargar?.productImage ?? null;
  const preview =
    imagePreviewUrl ||
    (importedMedia ? resolveMediaThumbnail(importedMedia, 'small') : null) ||
    (!removeImage && existingMedia
      ? resolveMediaThumbnail(existingMedia, 'small')
      : null) ||
    remoteImage;

  useEffect(() => {
    if (!open) return;

    reset(getDefaults(encargar));
    setImageFile(null);
    setImportedMedia(null);
    setRemoteImage('');
    setRemoveImage(false);
    setImageError('');
    setAnalyzing(false);
    setFinalPriceTouched(Boolean(encargar));
  }, [open, encargar, reset]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!open || encargar || finalPriceTouched || suggestedPrice <= 0) return;
    setValue('finalPrice', suggestedPrice, { shouldValidate: true });
  }, [open, encargar, finalPriceTouched, suggestedPrice, setValue]);

  const handleAnalyze = async () => {
    const link = String(getValues('productLink') || '').trim();

    if (!/^https?:\/\//i.test(link)) {
      setValue('productLink', link, { shouldValidate: true });
      toast.error('Pega un enlace completo que empiece por http:// o https://');
      return;
    }

    setAnalyzing(true);

    try {
      const previewData = await fetchLinkPreview(link);

      if (!previewData) {
        throw new Error('No se encontraron datos en ese enlace');
      }

      if (previewData.title) {
        setValue('productName', previewData.title, { shouldValidate: true });
      }

      if (previewData.description) {
        setValue('productDescription', previewData.description, {
          shouldValidate: true,
        });
      }

      const shop =
        previewData.siteName || normalizeShopName(previewData.url || link);
      if (shop) {
        applyShopName(shop);
      }

      if (
        previewData.price !== null &&
        previewData.price !== undefined &&
        /^usd$/i.test(previewData.currency || '')
      ) {
        setValue('shopPrice', previewData.price, { shouldValidate: true });
      }

      if (previewData.imageMedia?.id) {
        setImportedMedia(previewData.imageMedia);
        setRemoteImage('');
        setRemoveImage(false);
        setImageFile(null);
        setImageError('');
      } else if (previewData.image) {
        setRemoteImage(previewData.image);
        setImportedMedia(null);
        setRemoveImage(false);
        setImageFile(null);
      }

      setFinalPriceTouched(false);
      toast.success('Datos del enlace cargados');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo leer el enlace'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    setImageError('');

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageError('Debe ser una imagen');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('Máximo 10 MB');
      return;
    }

    setImageFile(file);
    setImportedMedia(null);
    setRemoteImage('');
    setRemoveImage(false);
  };

  const clearImage = () => {
    setImageFile(null);
    setImportedMedia(null);
    setRemoteImage('');
    setRemoveImage(true);
    setImageError('');
  };

  const onSubmit = handleSubmit(async (values) => {
    const hasImage =
      imageFile ||
      importedMedia?.id ||
      (!removeImage && existingMedia?.id);

    if (!hasImage) {
      setImageError(
        'Añade una imagen manualmente: algunas tiendas no permiten descargarla.',
      );
      return;
    }

    try {
      const shopName =
        values.shopSelect === 'Otro'
          ? values.customShopName.trim()
          : values.shopSelect;

      await saveEncargar.mutateAsync({
        documentId: encargar?.documentId,
        values: { ...values, shopName },
        imageFile,
        importedMedia,
        removeImage,
        current: encargar,
      });
      toast.success(isEditing ? 'Encargar actualizado' : 'Encargar creado');
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar el encargar'));
    }
  });

  const saving = isSubmitting || saveEncargar.isPending;

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEditing ? 'Editar encargar' : 'Nuevo encargar'}
      description="Carga los datos del enlace y completa lo que falte. El producto aparecerá en la pestaña Encargar de la tienda."
      size="xl"
      closeOnBackdrop={!saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEditing ? 'Guardar cambios' : 'Publicar en tienda'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-2" noValidate>
        <div className="grid gap-2 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_16rem] min-[900px]:items-start">
          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Datos del producto
            </h3>

            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    label="Enlace del producto"
                    icon={TbLink}
                    placeholder="https://www.shein.com/..."
                    error={errors.productLink?.message}
                    {...register('productLink')}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAnalyze}
                  loading={analyzing}
                  className="shrink-0"
                >
                  <TbSparkles size={20} /> Analizar
                </Button>
              </div>

              <Input
                label="Nombre del producto"
                placeholder="Ej. Tenis deportivos talla 42"
                error={errors.productName?.message}
                {...register('productName')}
              />

              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="Categoría"
                  options={CATEGORY_OPTIONS}
                  error={errors.category?.message}
                  {...register('category')}
                />
                <Select
                  label="Tienda"
                  options={SHOP_OPTIONS}
                  error={errors.shopSelect?.message}
                  {...register('shopSelect')}
                />
              </div>

              {shopSelect === 'Otro' ? (
                <Input
                  label="Nombre de la tienda"
                  placeholder="Escribe la tienda"
                  error={errors.customShopName?.message}
                  {...register('customShopName')}
                />
              ) : null}

              <Select
                label="Enviado por"
                options={SENT_OPTIONS}
                error={errors.sentBy?.message}
                {...register('sentBy')}
              />

              <div>
                <label
                  htmlFor={`${formId}-description`}
                  className="mb-1 block text-sm font-medium text-ink-soft"
                >
                  Descripción (opcional)
                </label>
                <textarea
                  id={`${formId}-description`}
                  rows={2}
                  placeholder="Detalles del producto, talla, color…"
                  className="w-full rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand-500"
                  {...register('productDescription')}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Precios y entrega
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Precio tienda (USD)"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                tone="price"
                prefix="$"
                error={errors.shopPrice?.message}
                {...register('shopPrice', { valueAsNumber: true })}
              />
              <Input
                label="Peso (lb)"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                error={errors.weight?.message}
                {...register('weight', { valueAsNumber: true })}
              />
              <Input
                label="Días de entrega"
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                error={errors.deliveredTime?.message}
                {...register('deliveredTime', { valueAsNumber: true })}
              />
              <Input
                label="Precio final (CUP)"
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                tone="price"
                suffix="cup"
                error={errors.finalPrice?.message}
                {...register('finalPrice', {
                  valueAsNumber: true,
                  onChange: () => setFinalPriceTouched(true),
                })}
              />
            </div>

            <div className="mt-2 rounded-lg border border-percent/25 bg-percent/10 px-2.5 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-percent/80">
                    Precio sugerido
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-percent">
                    {suggestedPrice > 0 ? formatCup(suggestedPrice) : '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setValue('finalPrice', suggestedPrice, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                    setFinalPriceTouched(false);
                  }}
                  disabled={suggestedPrice <= 0}
                  className="rounded-lg border border-percent/30 bg-surface-raised px-2.5 py-1.5 text-[11px] font-semibold text-percent transition hover:bg-percent/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Usar sugerido
                </button>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-faint">
                (Precio tienda + impuesto de tarjeta) × dólar + peso × libra × dólar.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Imagen
            </h3>

            <div className="space-y-2">
              <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-surface-raised">
                {preview ? (
                  <img
                    src={preview}
                    alt="Vista previa del producto"
                    className="h-full w-full object-cover"
                    onError={() => {
                      if (remoteImage) {
                        setRemoteImage('');
                        toast.error('No se pudo mostrar esa imagen');
                      }
                    }}
                  />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-ink-faint">
                    <TbPhoto size={34} aria-hidden="true" />
                    <span className="text-[11px]">Sin imagen</span>
                  </span>
                )}
              </div>

              {remoteImage ? (
                <p className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] leading-relaxed text-amber-200">
                  <TbAlertTriangle size={14} className="mt-0.5 shrink-0" />
                  No se pudo guardar. Súbela manualmente.
                </p>
              ) : null}

              <div className="flex gap-2">
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-raised px-2 py-2 text-[11px] font-medium text-ink-soft transition hover:border-brand-500/50 hover:text-ink">
                  <TbUpload size={17} aria-hidden="true" /> Subir imagen
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </label>
                {preview ? (
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Quitar imagen"
                    className="rounded-lg border border-line bg-surface-raised px-2.5 text-ink-faint transition hover:bg-danger/10 hover:text-danger"
                  >
                    <TbX size={18} />
                  </button>
                ) : null}
              </div>

              {imageError ? (
                <p className="text-[11px] font-medium text-danger">{imageError}</p>
              ) : null}

              <label className="flex items-start gap-2 rounded-lg border border-line bg-surface-raised px-2.5 py-1.5">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-line accent-brand-500"
                  {...register('isActive')}
                />
                <span>
                  <span className="block text-xs font-medium text-ink-soft">
                    Visible en la tienda
                  </span>
                  <span className="block text-[10px] text-ink-faint">
                    Desmárcalo para ocultarlo.
                  </span>
                </span>
              </label>
            </div>
          </section>
        </div>
      </form>
    </Modal>
  );
}
