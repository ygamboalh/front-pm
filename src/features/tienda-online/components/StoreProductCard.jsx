import {
  TbBuildingBank,
  TbPackages,
  TbPhoto,
  TbPlayerPlayFilled,
  TbShoppingBag,
  TbShoppingCart,
  TbTag,
  TbTruckDelivery,
} from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { formatNumber, formatCup } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  getYouTubeId,
  resolveStoreImage,
  storeProductPath,
} from '../api';
import { resolveProductPricing } from '../pricing';

export default function StoreProductCard({
  product,
  transferPercent = 0,
  cartQuantity = 0,
  onWatchVideo,
  onOpenProduct,
  onBuy,
  onAddToCart,
}) {
  const navigate = useNavigate();
  const coming = product.status === 'coming';
  const image = resolveStoreImage(product.image);
  const hasVideo = Boolean(getYouTubeId(product.videoUrl));
  const detailsHref = storeProductPath(product.id);
  const pricing = resolveProductPricing(product);
  const hasDiscount = pricing.hasDiscount;
  const stockCount = coming
    ? product.quantity
    : (product.availableQuantity ?? product.quantity);
  const outOfStock = !coming && Number(stockCount) <= 0;
  const isLastUnit = !coming && Number(stockCount) === 1;

  return (
    <article
      onClick={(event) => {
        if (event.target.closest('a,button')) return;
        onOpenProduct?.();
        navigate(detailsHref);
      }}
      className={cn(
        'group flex cursor-pointer flex-col overflow-hidden rounded-2xl border shadow-store-card transition duration-200 hover:-translate-y-0.5',
        hasDiscount
          ? 'border-amber-200 bg-amber-50/80 hover:border-amber-300'
          : 'border-store-line bg-store-surface hover:border-brand-300',
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-store-soft">
        {image ? (
          <Link
            to={detailsHref}
            onClick={() => onOpenProduct?.()}
            className="block h-full w-full cursor-pointer"
            aria-label={`Ver detalles de ${product.description}`}
          >
            <img
              src={image}
              alt={product.description}
              loading="lazy"
              className={cn(
                'h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]',
                coming && 'opacity-70 grayscale-[35%]',
              )}
            />
          </Link>
        ) : (
          <Link
            to={detailsHref}
            onClick={() => onOpenProduct?.()}
            aria-label={`Ver detalles de ${product.description}`}
            className="flex h-full w-full items-center justify-center text-store-ink-faint"
          >
            <TbPhoto size={51} aria-hidden="true" />
          </Link>
        )}

        {hasDiscount ? (
          <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            -{pricing.percent}%
          </span>
        ) : null}

        {hasVideo ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-store-surface/90 px-1.5 py-0.5 text-[9px] font-semibold text-store-gain shadow-sm backdrop-blur-sm">
            <TbPlayerPlayFilled size={11} aria-hidden="true" /> Video
          </span>
        ) : null}

        {coming ? (
          <span className="absolute left-3 top-3 inline-flex rounded-full bg-store-surface/90 p-0.5 shadow-sm backdrop-blur-sm">
            <Badge variant="warning-light">Próximamente</Badge>
          </span>
        ) : null}

        {outOfStock ? (
          <span
            className={cn(
              'absolute left-3 inline-flex rounded-full bg-store-surface/90 p-0.5 shadow-sm backdrop-blur-sm',
              hasDiscount ? 'top-12' : 'top-3',
            )}
          >
            <Badge variant="warning-light">Apartado</Badge>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 px-2.5 py-2.5">
        <p className="flex items-center gap-1 text-[9px] font-medium uppercase tracking-wide text-store-ink-faint">
          <CategoryIcon category={product.category} size={14} />
          {product.category}
        </p>
        <h3 className="line-clamp-2 text-[12px] font-semibold leading-[1.25] text-store-ink">
          <Link
            to={detailsHref}
            onClick={() => onOpenProduct?.()}
            className="transition hover:text-brand-700"
          >
            {product.description}
          </Link>
        </h3>

        {product.condition ? (
          <span className="inline-flex items-center gap-1 truncate text-[9px] font-medium leading-tight text-store-ink-faint">
            <TbTag size={12} aria-hidden="true" />
            <span className="truncate">{product.condition}</span>
          </span>
        ) : null}

        {product.freeShipping ? (
          <p className="inline-flex w-fit items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-store-gain ring-1 ring-inset ring-emerald-200">
            <TbTruckDelivery size={14} aria-hidden="true" />
            Mensajería gratis
          </p>
        ) : (
          <p className="inline-flex w-fit items-center gap-1 rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-orange-700 ring-1 ring-inset ring-orange-300">
            <TbTruckDelivery size={14} aria-hidden="true" />
            Mensajería
          </p>
        )}

        <span
          className={cn(
            'inline-flex items-center gap-1 leading-tight',
            isLastUnit
              ? 'w-fit rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-store-danger ring-1 ring-inset ring-rose-200'
              : 'text-[9px] font-medium text-store-ink-faint',
          )}
        >
          <TbPackages size={13} aria-hidden="true" />
          {isLastUnit ? (
            '¡Solo 1 disponible!'
          ) : (
            <>
              {formatNumber(stockCount)}{' '}
              {coming ? 'en camino' : 'disponibles'}
            </>
          )}
        </span>

        <div className="mt-auto space-y-1 pt-1">
          {coming ? (
            <p className="text-xs font-semibold leading-tight text-store-ink-soft">
              Precio: por determinar
            </p>
          ) : (
            <div>
              {hasDiscount ? (
                <>
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-orange-700">
                    Precio local
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span
                      className="text-[10px] font-medium tabular-nums text-store-ink-faint line-through"
                      title="P. local"
                    >
                      ${formatNumber(pricing.localPrice)}
                    </span>
                    <p className="text-base font-semibold leading-none tabular-nums text-orange-700">
                      <span className="mr-0.5 text-[10px] font-medium">
                        $
                      </span>
                      {formatNumber(pricing.finalPrice)}
                    </p>
                    {pricing.finalZelle ? (
                      <p className="text-xs font-semibold leading-none tabular-nums text-store-ink-soft">
                        {formatNumber(pricing.finalZelle)}{' '}
                        <span className="text-[10px] font-medium text-store-ink-muted">
                          zelle
                        </span>
                      </p>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[9px] font-semibold leading-tight text-orange-700">
                    Precio con rebaja · Ahorras{' '}
                    {formatCup(pricing.discountAmount)} ({pricing.percent}%)
                  </p>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    {pricing.savings > 0 ? (
                      <span
                        className="text-[10px] font-medium tabular-nums text-store-ink-faint line-through"
                        title="P. local"
                      >
                        ${formatNumber(pricing.localPrice)}
                      </span>
                    ) : null}
                    <p className="text-base font-semibold leading-none tabular-nums text-store-price">
                      <span className="mr-0.5 text-[10px] font-medium text-store-ink-muted">
                        $
                      </span>
                      {formatNumber(pricing.finalPrice)}
                    </p>
                    {pricing.finalZelle ? (
                      <p className="text-xs font-semibold leading-none tabular-nums text-store-ink-soft">
                        {formatNumber(pricing.finalZelle)}{' '}
                        <span className="text-[10px] font-medium text-store-ink-muted">
                          zelle
                        </span>
                      </p>
                    ) : null}
                  </div>
                  <p
                    className={
                      pricing.savings > 0
                        ? 'mt-0.5 text-[9px] font-semibold leading-tight text-store-gain'
                        : 'mt-0.5 text-[9px] font-medium leading-tight text-store-ink-faint'
                    }
                  >
                    Precio en la app
                    {pricing.savings > 0
                      ? ` · Ahorras ${formatCup(pricing.savings)} (${pricing.savingsPercent}%)`
                      : ''}
                  </p>
                </>
              )}
              {transferPercent > 0 ? (
                <p
                  className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium leading-tight text-store-percent"
                  title={`${transferPercent}% aceptado por pago con transferencia`}
                >
                  <TbBuildingBank size={13} aria-hidden="true" />
                  Transferencia {transferPercent}%
                </p>
              ) : null}
            </div>
          )}

          {coming ? (
            <span className="flex w-full items-center justify-center rounded-lg border border-store-line px-2 py-1.5 text-center text-[10px] font-medium text-store-price">
              A la venta pronto
            </span>
          ) : onAddToCart ? (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={outOfStock}
              title={outOfStock ? 'Apartado por ahora' : 'Agregar al carrito'}
              aria-label={
                outOfStock
                  ? `${product.description} está apartado`
                  : `Agregar ${product.description} al carrito`
              }
              className="relative flex w-full items-center justify-center gap-1 rounded-lg bg-orange-500 py-1.5 text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-store-soft disabled:text-store-ink-faint"
            >
              <TbShoppingCart size={16} aria-hidden="true" />
              <span className="text-[10px] font-semibold leading-none">Agregar</span>
              {cartQuantity > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-store-ink px-1 text-[9px] font-semibold leading-none text-white">
                  {cartQuantity}
                </span>
              ) : null}
            </button>
          ) : onBuy ? (
            <button
              type="button"
              onClick={() => onBuy(product)}
              disabled={outOfStock}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-store-gain px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-store-gain/90 disabled:cursor-not-allowed disabled:bg-store-soft disabled:text-store-ink-faint"
            >
              <TbShoppingBag size={14} aria-hidden="true" />{' '}
              {outOfStock ? 'Apartado' : 'Comprar'}
            </button>
          ) : (
            <span className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-store-line px-2 py-1.5 text-[11px] font-medium text-store-ink-faint">
              <TbShoppingBag size={14} aria-hidden="true" /> Comprar
            </span>
          )}
        </div>

        {hasVideo && onWatchVideo ? (
          <button
            type="button"
            onClick={() => onWatchVideo?.(product)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-store-line bg-store-soft px-2 py-1.5 text-[10px] font-medium text-store-ink-soft transition hover:border-brand-300 hover:bg-store-soft hover:text-store-ink"
          >
            <TbPlayerPlayFilled size={16} aria-hidden="true" /> Ver video
          </button>
        ) : null}
      </div>
    </article>
  );
}
