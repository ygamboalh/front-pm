import { z } from 'zod';
import {
  ENCARGAR_CATEGORY_OPTIONS,
  ENCARGAR_SHOP_OPTIONS,
} from './constants';

export const encargarSchema = z
  .object({
    productLink: z
      .string()
      .trim()
      .min(1, 'Pega el enlace del producto')
      .refine((value) => /^https?:\/\//i.test(value), {
        message: 'El enlace debe empezar por http:// o https://',
      }),
    productName: z.string().trim().min(2, 'Escribe el nombre del producto'),
    category: z.enum(ENCARGAR_CATEGORY_OPTIONS),
    shopSelect: z.enum(ENCARGAR_SHOP_OPTIONS),
    customShopName: z.string().optional(),
    productDescription: z.string().optional(),
    shopPrice: z
      .number({ invalid_type_error: 'Introduce un número válido' })
      .min(0, 'No puede ser negativo'),
    weight: z
      .number({ invalid_type_error: 'Introduce un número válido' })
      .min(0, 'No puede ser negativo'),
    sentBy: z.enum(['Avion', 'Barco']),
    finalPrice: z
      .number({ invalid_type_error: 'Introduce un número válido' })
      .min(1, 'Indica el precio final'),
    deliveredTime: z
      .number({ invalid_type_error: 'Introduce un número válido' })
      .int('Debe ser un número entero')
      .min(1, 'Mínimo 1 día')
      .max(365, 'Máximo 365 días'),
    isActive: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.shopSelect === 'Otro' && !values.customShopName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customShopName'],
        message: 'Escribe el nombre de la tienda',
      });
    }
  });
