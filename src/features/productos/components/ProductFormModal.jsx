import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TbChevronDown, TbFolder, TbPhoto, TbUpload, TbX } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import MediaLibraryPicker from '@/shared/components/MediaLibraryPicker';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  PURCHASE_TYPE_LABELS,
  SENT_BY_LABELS,
  SENT_BY_OPTIONS,
  SHOP_OPTIONS,
  isNonCalculatedCategory,
} from '@/shared/lib/constants';
import { getShoppingCode } from '@/features/compras/api';
import { useOpenProductShopping } from '@/features/compras/hooks';
import {
  GAIN_PERCENT_OPTIONS,
  DISCOUNT_OPTIONS,
  PRODUCT_CATEGORY_OPTIONS,
  PRODUCT_CONDITION_OPTIONS,
  toSelectOptions,
} from '../constants';
import {
  computeProductCosts,
  getProductDefaults,
  productSchema,
} from '../schema';
import { useSaveProduct, useProductTypes } from '../hooks';
import ProductModalNav from './ProductModalNav';

const SHOP_SELECT_OPTIONS = toSelectOptions(SHOP_OPTIONS);
const SENT_OPTIONS = SENT_BY_OPTIONS.map((value) => ({
  value,
  label: SENT_BY_LABELS[value] || value,
}));
const DISCOUNT_SELECT_OPTIONS = DISCOUNT_OPTIONS.map((value) => ({
  value,
  label: `${value}%`,
}));
const CONDITION_SELECT_OPTIONS = toSelectOptions(PRODUCT_CONDITION_OPTIONS);
const ORIGIN_OPTIONS = [
  { value: 'internet', label: 'Internet' },
  { value: 'local', label: 'Local' },
];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGES = 3;
const QUANTITY_OPTIONS = Array.from({ length: 50 }, (_, index) => {
  const value = index + 1;
  return { value, label: `${value} ${value === 1 ? 'producto' : 'productos'}` };
});
const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

export default function ProductFormModal({
  open,
  onClose,
  product,
  duplicateProduct = null,
  configuration,
  reservedBy = '',
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  position = 0,
  total = 0,
  slideDirection = 'next',
  initialShoppingId = '',
  initialPurchaseType = '',
}) {
  const isEditing = Boolean(product);
  const isDuplicating = Boolean(duplicateProduct) && !product;
  const sourceProduct = product || duplicateProduct;
  const formId = useId();
  const saveProduct = useSaveProduct();
  const typesQuery = useProductTypes();
  const openShoppingQuery = useOpenProductShopping(open);
  const openShopping = openShoppingQuery.data ?? null;
  const shoppingOptions = useMemo(() => {
    const list = [];

    if (openShopping?.documentId) list.push(openShopping);

    const currentShopping = product?.shopping;
    if (
      currentShopping?.documentId &&
      !list.some((item) => item.documentId === currentShopping.documentId)
    ) {
      list.push(currentShopping);
    }

    if (
      initialShoppingId &&
      !list.some((item) => item.documentId === initialShoppingId)
    ) {
      list.push({
        documentId: initialShoppingId,
        purchaseType:
          initialPurchaseType === 'local' ? 'local' : 'internet',
      });
    }

    return list;
  }, [
    openShopping,
    product?.shopping,
    initialShoppingId,
    initialPurchaseType,
  ]);
  const defaultShoppingAppliedRef = useRef(false);
  const shoppingValueAppliedRef = useRef(false);
  const baseCategories = typesQuery.data?.length
    ? typesQuery.data
    : PRODUCT_CATEGORY_OPTIONS;
  const categoryValues =
    sourceProduct?.category && !baseCategories.includes(sourceProduct.category)
      ? [sourceProduct.category, ...baseCategories]
      : baseCategories;
  const categoryOptions = toSelectOptions(categoryValues);

  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [imageError, setImageError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: getProductDefaults(sourceProduct, configuration),
  });

  const watchedValues = watch();
  const shopSelect = watchedValues.shopSelect;
  const isLocal = watchedValues.purchaseOrigin === 'local';
  const isConjunto = isNonCalculatedCategory(watchedValues.category);
  const freeShipping = Boolean(watchedValues.freeShipping);
  const received = Boolean(watchedValues.received);
  const inDiscount = Boolean(watchedValues.isInDiscount);
  const canMarkReceived = ['Comprado', 'Enviado'].includes(
    sourceProduct?.deliveredStatus || 'Comprado',
  );
  const showArrivalDate = (canMarkReceived && received) || Boolean(watchedValues.arrivedAt);
  const { totalCost, gainPlanned, gainPercent } = computeProductCosts(watchedValues);
  const hasCost = totalCost > 0;
  const hasSalePrice = (Number(watchedValues.sellPrice) || 0) > 0;
  const quantity = Math.max(
    1,
    Math.min(50, Math.round(Number(watchedValues.quantity) || 1)),
  );

  useEffect(() => {
    if (open) {
      const defaults = getProductDefaults(sourceProduct, configuration);
      if (isDuplicating) {
        defaults.shoppingDocumentId = '';
        defaults.preAsignedTo = '';
        defaults.received = false;
        defaults.arrivedAt = '';
        defaults.isInDiscount = false;
        defaults.quantity = 1;
      } else if (!product) {
        if (initialShoppingId) {
          defaults.shoppingDocumentId = initialShoppingId;
        }
        if (initialPurchaseType === 'local' || initialPurchaseType === 'internet') {
          defaults.purchaseOrigin = initialPurchaseType;
        }
      }
      reset(defaults);
      defaultShoppingAppliedRef.current = false;
      shoppingValueAppliedRef.current = false;
      const images = Array.isArray(sourceProduct?.productImage)
        ? sourceProduct.productImage
        : sourceProduct?.productImage
          ? [sourceProduct.productImage]
          : [];
      setExistingImages(images);
      setNewFiles([]);
      setImageError('');
      setPickerOpen(false);
    }
  }, [
    open,
    product,
    duplicateProduct,
    isDuplicating,
    sourceProduct,
    configuration,
    initialShoppingId,
    initialPurchaseType,
    reset,
  ]);

  useEffect(() => {
    if (
      !open ||
      shoppingValueAppliedRef.current ||
      !openShoppingQuery.isSuccess
    ) {
      return;
    }

    shoppingValueAppliedRef.current = true;
    const intended = product
      ? product.shopping?.documentId || ''
      : initialShoppingId || getValues('shoppingDocumentId');

    if (!intended) return;
    if (!shoppingOptions.some((item) => item.documentId === intended)) return;

    setValue('shoppingDocumentId', intended, { shouldDirty: false });
  }, [
    open,
    product,
    initialShoppingId,
    openShoppingQuery.isSuccess,
    shoppingOptions,
    getValues,
    setValue,
  ]);

  useEffect(() => {
    if (!open || product || initialShoppingId) return;
    if (!openShoppingQuery.isSuccess || defaultShoppingAppliedRef.current) {
      return;
    }

    defaultShoppingAppliedRef.current = true;
    if (getValues('shoppingDocumentId')) return;
    if (isNonCalculatedCategory(getValues('category'))) return;
    if (!openShopping?.documentId) return;

    setValue('shoppingDocumentId', openShopping.documentId, {
      shouldDirty: false,
    });
    if (openShopping.purchaseType === 'local') {
      setValue('purchaseOrigin', 'local', { shouldDirty: false });
    }
  }, [
    open,
    product,
    initialShoppingId,
    openShoppingQuery.isSuccess,
    openShopping,
    getValues,
    setValue,
  ]);

  useEffect(() => {
    if (!open || !isConjunto) return;
    if (getValues('shoppingDocumentId')) {
      setValue('shoppingDocumentId', '', { shouldDirty: true });
    }
  }, [open, isConjunto, getValues, setValue]);

  const shoppingSelectOptions = isConjunto
    ? [{ value: '', label: 'No aplica (Conjunto)' }]
    : [
        { value: '', label: 'Sin compra' },
        ...shoppingOptions.map((shopping) => ({
          value: shopping.documentId,
          label: `${getShoppingCode(shopping)} · ${
            PURCHASE_TYPE_LABELS[
              shopping.purchaseType === 'local' ? 'local' : 'internet'
            ]
          }`,
        })),
      ];

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);

    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [newFiles]);

  const totalImages = existingImages.length + newFiles.length;

  const handleFilesChange = (event) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setImageError('');

    if (files.length === 0) return;

    const invalid = files.find((file) => !file.type.startsWith('image/'));
    if (invalid) {
      setImageError('Solo se permiten archivos de imagen');
      return;
    }

    const tooLarge = files.find((file) => file.size > MAX_IMAGE_SIZE);
    if (tooLarge) {
      setImageError('Cada imagen debe pesar menos de 10 MB');
      return;
    }

    setNewFiles((current) => {
      const next = [...current, ...files];
      if (existingImages.length + next.length > MAX_IMAGES) {
        setImageError(`Máximo ${MAX_IMAGES} imágenes por producto`);
        return current;
      }
      return next;
    });
  };

  const removeExisting = (id) => {
    setExistingImages((current) => current.filter((image) => image.id !== id));
  };

  /**
   * Añade imágenes ya existentes en la Media Library. Solo se guarda su id,
   * así que al guardar el producto no se sube ningún archivo nuevo.
   */
  const handlePickFromLibrary = (picked) => {
    setImageError('');

    setExistingImages((current) => {
      const known = new Set(current.map((image) => image.id));
      const additions = picked.filter((image) => !known.has(image.id));
      const next = [...current, ...additions];

      if (next.length > MAX_IMAGES) {
        setImageError(`Máximo ${MAX_IMAGES} imágenes por producto`);
        return current;
      }

      return next;
    });
  };

  const removeNew = (index) => {
    setNewFiles((current) => current.filter((_, position) => position !== index));
  };

  const onSubmit = handleSubmit(async (values) => {
    if (totalImages === 0) {
      setImageError('Añade al menos una imagen del producto');
      return;
    }

    try {
      await saveProduct.mutateAsync({
        documentId: product?.documentId,
        values,
        files: newFiles,
        keepImageIds: existingImages.map((image) => image.id),
        current: product,
      });
      toast.success(
        isEditing
          ? 'Producto actualizado'
          : isDuplicating
            ? quantity > 1
              ? `${quantity} copias creadas`
              : 'Producto duplicado'
            : quantity > 1
              ? `${quantity} productos creados`
              : 'Producto creado',
      );
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar el producto'));
    }
  });

  const saving = isSubmitting || saveProduct.isPending;

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={
        isEditing ? (
          <span className="flex flex-wrap items-center gap-2">
            Editar producto
            {reservedBy ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                Reservado por: {reservedBy}
              </span>
            ) : null}
          </span>
        ) : isDuplicating ? (
          'Duplicar producto'
        ) : (
          'Nuevo producto'
        )
      }
      description={
        isEditing
          ? product?.productDescription
          : isDuplicating
            ? `Copia de ${duplicateProduct?.productDescription || 'producto'}`
            : 'Registra un artículo del inventario y sus imágenes.'
      }
      size="2xl"
      closeOnBackdrop={!saving}
      headerActions={
        isEditing ? (
          <ProductModalNav
            position={position}
            total={total}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={onPrev}
            onNext={onNext}
            disabled={saving}
          />
        ) : null
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEditing
              ? 'Guardar cambios'
              : isDuplicating
                ? quantity > 1
                  ? `Crear ${quantity} copias`
                  : 'Guardar copia'
                : quantity > 1
                  ? `Crear ${quantity} productos`
                  : 'Crear producto'}
          </Button>
        </>
      }
    >
      <div className="space-y-2.5">
        <form
          id={formId}
          key={
            product?.documentId ||
            product?.id ||
            (duplicateProduct
              ? `duplicate-${duplicateProduct.documentId || duplicateProduct.id}`
              : 'new')
          }
          onSubmit={onSubmit}
          className={cn(
            'space-y-2.5',
            slideDirection === 'prev'
              ? 'animate-slide-in-prev'
              : 'animate-slide-in-next',
            'motion-reduce:animate-none',
          )}
          noValidate
        >
        <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
          <div className="space-y-2.5">
          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Datos generales
            </h3>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <Select
                label="Categoría"
                placeholder="Elige categoría"
                options={categoryOptions}
                error={errors.category?.message}
                {...register('category')}
              />
              {!isLocal ? (
                <div className="space-y-2">
                  <Select
                    label="Tienda"
                    options={SHOP_SELECT_OPTIONS}
                    error={errors.shopSelect?.message}
                    {...register('shopSelect')}
                  />
                  {shopSelect === 'Otra' ? (
                    <Input
                      aria-label="Nombre de la tienda"
                      placeholder="Nombre de la tienda"
                      error={errors.customShopName?.message}
                      {...register('customShopName')}
                    />
                  ) : null}
                </div>
              ) : (
                <>
                  <input type="hidden" {...register('shopSelect')} />
                  <input type="hidden" {...register('customShopName')} />
                </>
              )}
              {!isLocal ? (
                <Select
                  label="Enviado por"
                  options={SENT_OPTIONS}
                  error={errors.sentBy?.message}
                  {...register('sentBy')}
                />
              ) : (
                <input type="hidden" {...register('sentBy')} />
              )}
              <Select
                label="Estado del producto"
                options={CONDITION_SELECT_OPTIONS}
                error={errors.condition?.message}
                {...register('condition')}
              />
              <Select
                label="Origen de compra"
                options={ORIGIN_OPTIONS}
                error={errors.purchaseOrigin?.message}
                {...register('purchaseOrigin')}
              />
              <Select
                label="Compra"
                options={shoppingSelectOptions}
                disabled={isConjunto}
                hint={
                  isConjunto
                    ? 'Los productos Conjunto no se asocian a compras.'
                    : undefined
                }
                error={errors.shoppingDocumentId?.message}
                {...register('shoppingDocumentId', {
                  onChange: (event) => {
                    const selected = shoppingOptions.find(
                      (item) => item.documentId === event.target.value,
                    );

                    if (selected) {
                      setValue(
                        'purchaseOrigin',
                        selected.purchaseType === 'local' ? 'local' : 'internet',
                        { shouldDirty: true },
                      );
                    }
                  },
                })}
              />

              <Input
                label="Fecha de compra"
                type="date"
                error={errors.buyDate?.message}
                {...register('buyDate')}
              />
              <Input
                label="Fecha de alta"
                type="date"
                error={errors.productCreatedAt?.message}
                {...register('productCreatedAt')}
              />
              {isEditing && product?.deliveredStatus === 'Comprado' ? (
                <Input
                  label="Reservado para"
                  inputMode="tel"
                  placeholder="Teléfono del cliente"
                  error={errors.preAsignedTo?.message}
                  {...register('preAsignedTo')}
                />
              ) : null}
              {!isEditing ? (
                <Select
                  label="Cantidad"
                  options={QUANTITY_OPTIONS}
                  error={errors.quantity?.message}
                  {...register('quantity', { valueAsNumber: true })}
                />
              ) : null}

              <Input
                label="Enlace del producto"
                placeholder="https://tienda.com/producto"
                error={errors.productLink?.message}
                {...register('productLink')}
              />
              <div className="col-span-2 grid gap-2.5 sm:col-span-3 sm:grid-cols-3">
                <Input
                  label="Video de YouTube"
                  placeholder="https://www.youtube.com/watch?v=..."
                  error={errors.videoUrl?.message}
                  {...register('videoUrl')}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Descripción"
                    placeholder="Ej. Tenis deportivos talla 42"
                    error={errors.productDescription?.message}
                    {...register('productDescription')}
                  />
                </div>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <Input
                  label="Descripción larga"
                  placeholder="Detalles ampliados del producto"
                  error={errors.longDescription?.message}
                  {...register('longDescription')}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Imágenes
            </h3>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {existingImages.map((image) => (
                <div key={image.id} className="relative shrink-0">
                  <img
                    src={resolveMediaThumbnail(image, 'thumbnail')}
                    alt={image.name || 'Imagen del producto'}
                    className="h-20 w-20 rounded-xl object-cover ring-1 ring-line"
                  />
                  <button
                    type="button"
                    onClick={() => removeExisting(image.id)}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-canvas-deep p-1 text-white shadow transition hover:bg-rose-600"
                    aria-label={`Quitar imagen ${image.name || image.id}`}
                  >
                    <TbX size={18} />
                  </button>
                </div>
              ))}

              {newFiles.map((file, index) => (
                <div key={`${file.name}-${index}`} className="relative shrink-0">
                  <img
                    src={newPreviews[index]}
                    alt={file.name}
                    className="h-20 w-20 rounded-xl object-cover ring-1 ring-brand-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => removeNew(index)}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-canvas-deep p-1 text-white shadow transition hover:bg-rose-600"
                    aria-label={`Quitar imagen ${file.name}`}
                  >
                    <TbX size={18} />
                  </button>
                </div>
              ))}

              {totalImages < MAX_IMAGES ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-brand-500/40 bg-brand-500/5 text-brand-200 transition hover:border-brand-500/70 hover:bg-brand-500/10"
                  >
                    <TbFolder size={24} />
                    <span className="text-[10px] font-medium">Biblioteca</span>
                  </button>

                  <label className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-surface-raised text-ink-faint transition hover:border-brand-500/50 hover:text-brand-200">
                    <TbUpload size={24} />
                    <span className="text-[10px] font-medium">Subir</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={handleFilesChange}
                    />
                  </label>
                </>
              ) : null}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                <TbPhoto size={17} aria-hidden="true" />
                {totalImages} de {MAX_IMAGES} imágenes · máx. 10 MB
              </p>
              {imageError ? (
                <p className="text-xs font-medium text-danger">{imageError}</p>
              ) : null}
            </div>
          </section>
        </div>
          <section className="rounded-xl border border-line bg-canvas/30 p-2.5">
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              {isLocal ? 'Precios' : 'Precios y medidas'}
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {isLocal ? (
                <div className="col-span-2 space-y-1.5">
                  <Input
                    label="Costo de compra ($)"
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="0"
                    tone="price"
                    prefix="$"
                    hint="Costo real del producto comprado localmente. No se suma el 12 % ni envío por libra."
                    error={errors.localCost?.message}
                    {...register('localCost', { valueAsNumber: true })}
                  />
                </div>
              ) : (
                <>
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
                    label="Precio del Zelle ($)"
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="0"
                    tone="percent"
                    prefix="$"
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
                    error={errors.poundPrice?.message}
                    {...register('poundPrice', { valueAsNumber: true })}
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
                </>
              )}

              <div className="col-span-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="sellPrice"
                    className="text-sm font-medium text-ink-soft"
                  >
                    Precio de venta
                  </label>
                  <span className="relative inline-flex items-center">
                    <select
                      aria-label="Margen sobre el precio de venta"
                      title="Margen sobre el precio de venta"
                      className="h-6 appearance-none rounded-md border border-percent/30 bg-percent/10 pl-2 pr-6 text-[11px] font-semibold text-percent outline-none transition focus:border-percent/60"
                      {...register('gainPercent', {
                        valueAsNumber: true,
                        onChange: (event) => {
                          const percent = Number(event.target.value);
                          const { totalCost: cost } = computeProductCosts(getValues());
                          const suggested =
                            cost > 0 && percent < 100
                              ? Math.round(cost / (1 - percent / 100))
                              : 0;
                          setValue('sellPrice', suggested, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        },
                      })}
                    >
                      {GAIN_PERCENT_OPTIONS.map((percent) => (
                        <option
                          key={percent}
                          value={percent}
                          className="bg-surface text-ink"
                        >
                          {percent}%
                        </option>
                      ))}
                    </select>
                    <TbChevronDown
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-1.5 text-percent"
                    />
                  </span>
                </div>
                <Input
                  id="sellPrice"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="0"
                  tone="price"
                  placeholder="0"
                  prefix="$"
                  error={errors.sellPrice?.message}
                  {...register('sellPrice', { valueAsNumber: true })}
                />
              </div>

              <div className={isEditing ? '' : 'col-span-2'}>
                <Input
                  label="Precio en el local ($)"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="0"
                  tone="price"
                  prefix="$"
                  error={errors.outPrice?.message}
                  {...register('outPrice', { valueAsNumber: true })}
                />
              </div>

              <div className={isEditing ? '' : 'col-span-2'}>
                <Select
                  label="Descuento aplicable"
                  options={DISCOUNT_SELECT_OPTIONS}
                  error={errors.discountAplicable?.message}
                  {...register('discountAplicable', { valueAsNumber: true })}
                />
              </div>

              {isEditing ? (
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-ink-soft">
                    Descuento activo
                  </span>
                  <label className="flex h-[42px] cursor-pointer items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised px-3">
                    <span
                      className={cn(
                        'text-xs font-medium',
                        inDiscount ? 'text-price' : 'text-ink-muted',
                      )}
                    >
                      {inDiscount ? 'Activado' : 'Desactivado'}
                    </span>
                    <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        {...register('isInDiscount')}
                      />
                      <span className="h-5 w-9 rounded-full bg-surface-hover ring-1 ring-inset ring-line transition peer-checked:bg-price/25 peer-checked:ring-price/40" />
                      <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-ink-faint transition peer-checked:translate-x-4 peer-checked:bg-price" />
                    </span>
                  </label>
                </div>
              ) : null}

              <div className="col-span-2 space-y-1.5">
                <span className="block text-sm font-medium text-ink-soft">
                  Mensajería
                </span>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-surface-raised px-3 py-2">
                  <span className="min-w-0">
                    <span
                      className={cn(
                        'block text-xs font-semibold',
                        freeShipping ? 'text-gain' : 'text-orange-700',
                      )}
                    >
                      {freeShipping ? 'Mensajería gratis' : 'Con mensajería'}
                    </span>
                    <span className="block text-[10px] leading-tight text-ink-muted">
                      {freeShipping
                        ? 'El cliente no paga mensajería por este producto.'
                        : 'Se cobra la mensajería normal según la zona de entrega.'}
                    </span>
                  </span>
                  <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      {...register('freeShipping')}
                    />
                    <span className="h-5 w-9 rounded-full bg-surface-hover ring-1 ring-inset ring-line transition peer-checked:bg-gain/25 peer-checked:ring-gain/40" />
                    <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-ink-faint transition peer-checked:translate-x-4 peer-checked:bg-gain" />
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-price/10 px-2 py-2 ring-1 ring-inset ring-price/20">
                <p className="text-[10px] font-medium uppercase tracking-wide text-price/80">
                  Coste total
                </p>
                <p className="text-sm font-semibold tabular-nums text-price">
                  {formatCup(totalCost)}
                </p>
              </div>
              <div
                className={cn(
                  'rounded-lg px-2 py-2 ring-1 ring-inset',
                  gainPlanned >= 0
                    ? 'bg-gain/10 ring-gain/20'
                    : 'bg-danger/10 ring-danger/20',
                )}
              >
                <p
                  className={cn(
                    'text-[10px] font-medium uppercase tracking-wide',
                    gainPlanned >= 0 ? 'text-gain/80' : 'text-danger/80',
                  )}
                >
                  Ganancia
                </p>
                <p
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    gainPlanned >= 0 ? 'text-gain' : 'text-danger',
                  )}
                >
                  {formatCup(gainPlanned)}
                </p>
              </div>
              <div className="rounded-lg bg-percent/10 px-2 py-2 ring-1 ring-inset ring-percent/20">
                <p className="text-[10px] font-medium uppercase tracking-wide text-percent/80">
                  % margen
                </p>
                <p className="text-sm font-semibold tabular-nums text-percent">
                  {hasCost && hasSalePrice
                    ? `${percentFormatter.format(gainPercent)} %`
                    : '—'}
                </p>
              </div>
            </div>

            {canMarkReceived ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised px-3 py-2">
                  <span className="text-xs font-medium text-ink-soft">
                    ¿Ya llegó?
                  </span>
                  <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      {...register('received', {
                        onChange: (event) => {
                          if (event.target.checked) {
                            if (!getValues('arrivedAt')) {
                              setValue(
                                'arrivedAt',
                                new Date().toISOString().slice(0, 10),
                                { shouldDirty: true },
                              );
                            }
                          } else {
                            setValue('arrivedAt', '', { shouldDirty: true });
                          }
                        },
                      })}
                    />
                    <span className="h-5 w-9 rounded-full bg-surface-hover ring-1 ring-inset ring-line transition peer-checked:bg-gain/25 peer-checked:ring-gain/40" />
                    <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-ink-faint transition peer-checked:translate-x-4 peer-checked:bg-gain" />
                  </span>
                </label>

                {showArrivalDate ? (
                  <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised px-3 py-2">
                    <span className="text-xs font-medium text-ink-soft">
                      Llegada
                    </span>
                    <input
                      type="date"
                      aria-label="Fecha de llegada"
                      className="h-8 min-w-0 rounded-md border border-line bg-surface px-2 text-xs text-ink outline-none transition focus:border-brand-500"
                      {...register('arrivedAt')}
                    />
                  </label>
                ) : null}

                {errors.arrivedAt ? (
                  <p className="col-span-2 text-xs font-medium text-danger">
                    {errors.arrivedAt.message}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

        </div>
      </form>
      </div>

      <MediaLibraryPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onConfirm={handlePickFromLibrary}
        selectedIds={existingImages.map((image) => image.id)}
        maxSelectable={MAX_IMAGES}
      />
    </Modal>
  );
}
