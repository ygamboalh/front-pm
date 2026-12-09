import { TbMinus, TbPlus, TbShoppingCart, TbTrash } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { useMyOrders } from '@/features/orders/hooks';
import { cartUnitCount, useCartStore } from './store';
import { computeCartTotals } from './totals';
import { resolveStoreImage } from '@/features/tienda-online/api';

export default function CartModal({ open, onClose, onCheckout, user }) {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const isLoggedIn = Boolean(user);
  const myOrdersQuery = useMyOrders(Boolean(open) && isLoggedIn);

  const units = cartUnitCount(items);
  const totals = computeCartTotals({
    items,
    user,
    myOrders: myOrdersQuery.data ?? [],
  });
  const linesByKey = new Map(totals.lines.map((line) => [line.key, line]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Carrito"
      description={
        units > 0
          ? `${formatNumber(units)} ${units === 1 ? 'artículo' : 'artículos'}`
          : 'Todavía no has agregado nada'
      }
      variant="light"
      size="md"
      footer={
        items.length > 0 ? (
          <>
            <Button variant="secondary-light" onClick={onClose}>
              Seguir comprando
            </Button>
            <Button onClick={onCheckout}>
              {isLoggedIn ? 'Finalizar compra' : 'Iniciar sesión para comprar'}
            </Button>
          </>
        ) : (
          <Button variant="secondary-light" onClick={onClose}>
            Volver a la tienda
          </Button>
        )
      }
    >
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-soft/50 px-4 py-10 text-center">
          <TbShoppingCart
            size={40}
            className="mx-auto text-store-ink-faint"
            aria-hidden="true"
          />
          <p className="mt-2 text-xs font-medium text-store-ink">
            Tu carrito está vacío
          </p>
          <p className="mt-1 text-[11px] text-store-ink-muted">
            Agrega productos con el botón del carrito.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <ul className="space-y-1.5">
            {items.map((item) => {
              const line = linesByKey.get(item.key);
              const image = resolveStoreImage(item.image);
              const maxQuantity =
                Number(item.maxQuantity) || item.quantity || 1;
              const atMax = item.quantity >= maxQuantity;
              const baseLine =
                line?.baseLine ?? (Number(item.price) || 0) * item.quantity;
              const lineTotal = line?.lineTotal ?? baseLine;
              const lineDiscount = line?.lineDiscount ?? 0;
              const effectivePercent = line?.effectivePercent ?? 0;

              return (
                <li
                  key={item.key}
                  className="flex min-h-20 overflow-hidden rounded-2xl border border-store-line bg-store-surface"
                >
                  <div className="relative w-20 shrink-0 self-stretch overflow-hidden bg-store-soft">
                    {image ? (
                      <img
                        src={image}
                        alt={item.description}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center">
                        <TbShoppingCart
                          size={28}
                          className="text-store-ink-faint"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 gap-2 p-2">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 pr-1 text-xs font-semibold leading-snug text-store-ink">
                        {item.description}
                      </p>

                      <p className="mt-0.5 truncate text-[10px] text-store-ink-muted">
                        {item.category || 'Sin categoría'} · ×
                        {formatNumber(item.quantity)}
                      </p>

                      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
                        {lineDiscount > 0 ? (
                          <span className="text-[10px] tabular-nums text-store-ink-faint line-through">
                            {formatCup(baseLine)}
                          </span>
                        ) : null}
                        <span className="text-sm font-semibold tabular-nums text-store-price">
                          {formatCup(lineTotal)}
                        </span>
                        {lineDiscount > 0 ? (
                          <span className="text-[10px] font-semibold text-store-gain">
                            −{formatCup(lineDiscount)} (
                            {formatNumber(effectivePercent)}%)
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Quitar ${item.description}`}
                        className="rounded-md p-1 text-store-ink-faint transition hover:bg-rose-50 hover:text-store-danger"
                      >
                        <TbTrash size={15} />
                      </button>

                      <div className="flex flex-col items-end gap-1">
                        <p className="text-[10px] font-medium text-store-ink-muted">
                          Quedan{' '}
                          <span className="font-semibold text-store-ink">
                            {formatNumber(maxQuantity)}
                          </span>
                        </p>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.key, item.quantity - 1)
                            }
                            aria-label="Quitar una unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-store-line bg-store-surface text-store-ink-soft disabled:opacity-40"
                          >
                            <TbMinus size={13} />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums text-store-ink">
                            {formatNumber(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.key, item.quantity + 1)
                            }
                            disabled={atMax}
                            aria-label="Agregar una unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-store-line bg-store-surface text-store-ink-soft disabled:opacity-40"
                          >
                            <TbPlus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="divide-y divide-store-line rounded-2xl border border-store-line bg-store-soft/50 px-3 text-xs">
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-store-ink-muted">Subtotal</dt>
              <dd className="font-semibold tabular-nums text-store-ink">
                {formatCup(totals.baseTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-store-ink-muted">Descuento total</dt>
              <dd
                className={
                  totals.discountTotal > 0
                    ? 'font-semibold tabular-nums text-store-gain'
                    : 'font-semibold tabular-nums text-store-ink-muted'
                }
              >
                {totals.discountTotal > 0
                  ? `−${formatCup(totals.discountTotal)}`
                  : formatCup(0)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-store-ink-muted">Total de productos</dt>
              <dd className="font-semibold tabular-nums text-store-ink">
                {formatCup(totals.productsTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-store-ink-muted">Envío</dt>
              <dd className="text-[11px] text-store-ink-muted">
                Se calcula al finalizar
              </dd>
            </div>
          </dl>

          {totals.clientPercent > 0 ? (
            <p className="text-[10px] leading-relaxed text-store-ink-faint">
              Incluye {totals.clientLabel || 'descuento de cliente'}{' '}
              {totals.clientPercent}% aplicado al subtotal.
            </p>
          ) : isLoggedIn ? (
            <p className="text-[10px] leading-relaxed text-store-ink-faint">
              Tu descuento de cliente y el envío se confirman en el siguiente
              paso.
            </p>
          ) : (
            <p className="text-[10px] leading-relaxed text-store-ink-faint">
              Inicia sesión para aplicar tu descuento de cliente y confirmar la
              compra.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
