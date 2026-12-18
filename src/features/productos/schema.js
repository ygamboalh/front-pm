import { z } from 'zod';
import { SENT_BY_OPTIONS, SHOP_OPTIONS } from '@/shared/lib/constants';
import { GAIN_PERCENT_OPTIONS, DISCOUNT_OPTIONS, PRODUCT_CONDITION_OPTIONS } from './constants';

const money = (message = 'Introduce un número válido') =>
  z.number({ invalid_type_error: message }).min(0, 'No puede ser negativo');

const integer = (message = 'Introduce un número válido') =>
  z
    .number({ invalid_type_error: message })
    .int('Debe ser un número entero')
    .min(0, 'No puede ser negativo');

export const productSchema = z
  .object({
    category: z.string().trim().min(1, 'Selecciona una categoría'),
    condition: z.enum(PRODUCT_CONDITION_OPTIONS, {
      errorMap: () => ({ message: 'Selecciona el estado del producto' }),
    }),
    shopSelect: z.enum(SHOP_OPTIONS),
    customShopName: z.string().optional(),
    productDescription: z.string().trim().min(2, 'Describe el producto'),
    purchaseOrigin: z
      .enum(['internet', 'local'], {
        errorMap: () => ({ message: 'Selecciona el origen de compra' }),
      })
      .default('internet'),
    localCost: money().optional(),
    shoppingDocumentId: z.string().optional(),
    productLink: z
      .string()
      .trim()
      .max(500, 'Máximo 500 caracteres')
      .refine(
        (value) => !value || /^https?:\/\//i.test(value),
        'Escribe un enlace que empiece por http:// o https://',
      )
      .optional(),
    longDescription: z
      .string()
      .trim()
      .min(1, 'Escribe la descripción larga')
      .max(500, 'Máximo 500 caracteres'),
    sentBy: z.enum(SENT_BY_OPTIONS),
    productCreatedAt: z.string().min(1, 'Indica la fecha de alta'),
    buyDate: z.string().min(1, 'Indica la fecha de compra'),
    usdPrice: integer(),
    poundPrice: money(),
    shopPrice: money(),
    sellPrice: integer(),
    outPrice: integer(),
    gainPercent: z
      .number({ invalid_type_error: 'Selecciona un porcentaje' })
      .int()
      .refine((value) => GAIN_PERCENT_OPTIONS.includes(value), {
        message: 'Selecciona un porcentaje válido',
      }),
    discountAplicable: z
      .number({ invalid_type_error: 'Selecciona un descuento' })
      .int()
      .refine((value) => DISCOUNT_OPTIONS.includes(value), {
        message: 'Selecciona un descuento válido',
      }),
    freeShipping: z.boolean().optional(),
    isInDiscount: z.boolean().optional(),
    received: z.boolean().optional(),
    arrivedAt: z.string().optional(),
    videoUrl: z.string().trim().max(300, 'Máximo 300 caracteres').optional(),
    preAsignedTo: z.string().trim().max(30, 'Máximo 30 caracteres').optional(),
    weight: money(),
    quantity: z
      .number({ invalid_type_error: 'Introduce una cantidad' })
      .int('Debe ser un número entero')
      .min(1, 'Mínimo 1')
      .max(50, 'Máximo 50'),
  })
  .superRefine((values, ctx) => {
    if (values.shopSelect === 'Otra' && !values.customShopName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customShopName'],
        message: 'Escribe el nombre de la tienda',
      });
    }

    if (values.received && !values.arrivedAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['arrivedAt'],
        message: 'Indica la fecha de llegada',
      });
    }
  });

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function resolveShop(shopName) {
  const name = shopName?.trim() ?? '';
  if (SHOP_OPTIONS.includes(name) && name !== 'Otra') {
    return { shopSelect: name, customShopName: '' };
  }
  return { shopSelect: 'Otra', customShopName: name };
}

export function resolveProductShop(values) {
  return values.shopSelect === 'Otra'
    ? values.customShopName.trim()
    : values.shopSelect;
}

export function isLocalProduct(product) {
  return String(product?.purchaseOrigin || 'internet').trim().toLowerCase() === 'local';
}

export function computeProductCosts(values, usdOverride) {
  const sellPrice = Number(values.sellPrice) || 0;

  if (isLocalProduct(values)) {
    const rawLocalCost =
      values.localCost === undefined || values.localCost === null
        ? values.totalCost
        : values.localCost;
    const totalCost = Math.round(Number(rawLocalCost) || 0);
    const gainPlanned = Math.round(sellPrice - totalCost);
    const gainPercent = sellPrice > 0 ? (gainPlanned / sellPrice) * 100 : 0;

    return { totalCost, gainPlanned, gainPercent };
  }

  const usdPrice =
    Number(usdOverride === undefined ? values.usdPrice : usdOverride) || 0;
  const poundPrice = Number(values.poundPrice) || 0;
  const shopPrice = Number(values.shopPrice) || 0;
  const weight = Number(values.weight) || 0;

  const totalCost = Math.round(
    shopPrice * usdPrice * 1.12 + weight * poundPrice * usdPrice,
  );
  const gainPlanned = Math.round(sellPrice - totalCost);
  const gainPercent = sellPrice > 0 ? (gainPlanned / sellPrice) * 100 : 0;

  return { totalCost, gainPlanned, gainPercent };
}

export function computeSuggestedPrice(product, usdPrice) {
  const { totalCost } = computeProductCosts(product, usdPrice);
  const percent = Number(product?.gainPercent) || 0;

  if (totalCost <= 0 || percent >= 100) return 0;

  // El porcentaje guardado es el margen sobre el precio de venta.
  const suggested = Math.round(totalCost / (1 - percent / 100));
  // Igual que la tienda online: se redondea al millar más cercano.
  return Math.round(suggested / 1000) * 1000;
}

export function getProductDefaults(product, configuration) {
  if (product) {
    const local = isLocalProduct(product);

    return {
      category: product.category?.trim() || 'Otros',
      condition: PRODUCT_CONDITION_OPTIONS.includes(product.condition)
        ? product.condition
        : 'Nuevo',
      ...resolveShop(product.shopName),
      purchaseOrigin: local ? 'local' : 'internet',
      localCost: local
        ? Number(product.localCost ?? product.totalCost) || 0
        : 0,
      shoppingDocumentId:
        String(product.category || '').trim().toLowerCase() === 'conjunto'
          ? ''
          : product.shopping?.documentId || '',
      productDescription: product.productDescription ?? '',
      productLink: product.productLink ?? '',
      longDescription: product.longDescription ?? '',
      sentBy: SENT_BY_OPTIONS.includes(product.sentBy) ? product.sentBy : 'Avion',
      productCreatedAt: toDateInput(product.productCreatedAt),
      buyDate: toDateInput(product.buyDate),
      usdPrice: Number(product.usdPrice) || 0,
      poundPrice: Number(product.poundPrice) || 0,
      shopPrice: Number(product.shopPrice) || 0,
      sellPrice: Number(product.sellPrice) || 0,
      outPrice:
        Number(product.outPrice) || Number(product.sellPrice) || 0,
      gainPercent: GAIN_PERCENT_OPTIONS.includes(Number(product.gainPercent))
        ? Number(product.gainPercent)
        : 30,
      discountAplicable: DISCOUNT_OPTIONS.includes(Number(product.discountAplicable))
        ? Number(product.discountAplicable)
        : 0,
      freeShipping: Boolean(product.freeShipping),
      isInDiscount: Boolean(product.isInDiscount),
      received: false,
      arrivedAt:
        toDateInput(product.arrivedAt) ||
        (product.deliveredStatus === 'Recibido' ? toDateInput(new Date()) : ''),
      videoUrl: product.videoUrl ?? '',
      preAsignedTo: product.preAsignedTo ?? '',
      weight: Number(product.weight) || 0,
      quantity: 1,
    };
  }

  const today = new Date().toISOString().slice(0, 10);

  return {
    category: '',
    condition: 'Nuevo',
    shopSelect: SHOP_OPTIONS[0],
    customShopName: '',
    purchaseOrigin: 'internet',
    localCost: 0,
    shoppingDocumentId: '',
    productDescription: '',
    productLink: '',
    longDescription: '',
    videoUrl: '',
    preAsignedTo: '',
    sentBy: 'Avion',
    productCreatedAt: today,
    buyDate: today,
    usdPrice: configuration?.usdPrice ?? 0,
    poundPrice: configuration?.poundPrice ?? 0,
    shopPrice: 0,
    sellPrice: 0,
    outPrice: 0,
    gainPercent: 30,
    discountAplicable: 0,
    freeShipping: false,
    isInDiscount: false,
    received: false,
    arrivedAt: '',
    weight: 0,
    quantity: 1,
  };
}
