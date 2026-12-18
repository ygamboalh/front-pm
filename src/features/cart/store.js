import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storefrontGroupKey } from '@/features/tienda-online/api';

function normalizeMax(value) {
  const max = Math.floor(Number(value) || 0);
  return max > 0 ? max : 0;
}

function toCartLine(product, quantity, key, max) {
  return {
    key,
    productId: product.id,
    unitIds: Array.isArray(product.unitIds) ? [...product.unitIds] : [],
    description: product.description || 'Producto',
    category: product.category || '',
    image: product.imageThumb || product.image || null,
    price: Number(product.price) || 0,
    referencePrice: Number(product.outPrice) || 0,
    discountPercent: Number(product.discountPercent) || 0,
    freeShipping: Boolean(product.freeShipping),
    quantity: Math.min(max, Math.max(1, quantity)),
    maxQuantity: max,
  };
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        if (!product || product.status === 'coming') {
          return { ok: false, reason: 'unavailable' };
        }

        const key = storefrontGroupKey(product);
        const max = normalizeMax(product.availableQuantity);

        if (max <= 0) {
          return { ok: false, reason: 'stock' };
        }

        const items = get().items;
        const existing = items.find((item) => item.key === key);
        const currentQuantity = existing?.quantity ?? 0;

        if (currentQuantity >= max) {
          return { ok: false, reason: 'max', max };
        }

        const nextQuantity = Math.min(max, currentQuantity + quantity);

        set({
          items: existing
            ? items.map((item) =>
                item.key === key
                  ? {
                      ...item,
                      unitIds: Array.isArray(product.unitIds)
                        ? [...product.unitIds]
                        : item.unitIds,
                      price: Number(product.price) || item.price,
                      referencePrice: Number(product.outPrice) || 0,
                      discountPercent: Number(product.discountPercent) || 0,
                      freeShipping: Boolean(product.freeShipping),
                      maxQuantity: max,
                      quantity: nextQuantity,
                    }
                  : item,
              )
            : [...items, toCartLine(product, nextQuantity, key, max)],
        });

        return { ok: true, quantity: nextQuantity, max };
      },

      setQuantity: (key, quantity) => {
        const value = Math.floor(Number(quantity) || 0);

        if (value <= 0) {
          set({ items: get().items.filter((item) => item.key !== key) });
          return;
        }

        set({
          items: get().items.map((item) =>
            item.key === key
              ? {
                  ...item,
                  quantity: Math.min(value, normalizeMax(item.maxQuantity) || 1),
                }
              : item,
          ),
        });
      },

      removeItem: (key) => {
        set({ items: get().items.filter((item) => item.key !== key) });
      },

      clear: () => set({ items: [] }),

      /**
       * Reconcilia el carrito con la tienda más reciente: actualiza precio,
       * descuento y stock, y quita unidades que ya no existen. Devuelve los
       * nombres de las líneas eliminadas para poder avisar al cliente.
       */
      syncItems: (products = []) => {
        const groups = new Map();
        const entries = [];

        for (const product of products) {
          const key = storefrontGroupKey(product);
          groups.set(key, product);
          entries.push([key, product]);
        }

        const removed = [];
        const nextItems = [];

        for (const item of get().items) {
          let key = item.key;
          let group = groups.get(key);

          if (!group) {
            // La clave cambia si cambia el precio o se activa/desactiva una
            // rebaja. Buscamos la misma unidad para no borrar el artículo.
            const match = entries.find(
              ([, candidate]) =>
                candidate.id === item.productId ||
                (Array.isArray(candidate.unitIds) &&
                  candidate.unitIds.includes(item.productId)) ||
                (candidate.description === item.description &&
                  candidate.category === item.category),
            );

            if (match) {
              [key, group] = match;
            }
          }

          if (!group) {
            removed.push(item.description);
            continue;
          }

          const max = normalizeMax(group.availableQuantity);

          if (max <= 0) {
            removed.push(item.description);
            continue;
          }

          nextItems.push({
            ...item,
            key,
            unitIds: Array.isArray(group.unitIds)
              ? [...group.unitIds]
              : item.unitIds,
            price: Number(group.price) || item.price,
            referencePrice: Number(group.outPrice) || 0,
            discountPercent: Number(group.discountPercent) || 0,
            freeShipping: Boolean(group.freeShipping),
            maxQuantity: max,
            quantity: Math.min(item.quantity, max),
          });
        }

        set({ items: nextItems });

        return { removed };
      },
    }),
    {
      name: 'pm-store-cart',
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export function cartUnitCount(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}
