import {
  TbBrandWhatsapp,
  TbBuildingBank,
  TbPackages,
  TbPhoto,
  TbPlayerPlayFilled,
  TbShoppingBag,
  TbTag,
  TbTruckDelivery,
} from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { formatNumber, formatCup } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  buildWhatsAppLink,
  getYouTubeId,
  resolveStoreImage,
  storeProductPath,
} from '../api';

export default function StoreProductCard({
  product,
  whatsappNumber,
  transferPercent = 0,
  onWatchVideo,
  onOpenProduct,
  onBuy,
}) {
  const navigate = useNavigate();
  const coming = product.status === 'coming';
  const image = resolveStoreImage(product.image);
  const whatsappLink = coming ? null : buildWhatsAppLink(whatsappNumber, product);
  const hasVideo = Boolean(getYouTubeId(product.videoUrl));
  const detailsHref = storeProductPath(product.id);
  const appPrice = Number(product.price) || 0;
  const referencePrice = Number(product.outPrice) || 0;
  const hasReference = referencePrice > appPrice && appPrice > 0;
  const savings = hasReference ? referencePrice - appPrice : 0;
  const savingsPercent = hasReference
    ? Math.round((savings / referencePrice) * 100)
    : 0;

  return (
    <article
      onClick={(event) => {
        if (event.target.closest('a,button')) return;
        onOpenProduct?.();
        navigate(detailsHref);
      }}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-store-line bg-store-surface shadow-store-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-300"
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

        {coming ? null : (
          <p className="inline-flex items-center gap-1 text-[10px] font-medium leading-tight text-store-gain">
            <TbTruckDelivery size={15} aria-hidden="true" />
            Mensajería
          </p>
        )}

        <span className="inline-flex items-center gap-1 text-[9px] font-medium leading-tight text-store-ink-faint">
          <TbPackages size={13} aria-hidden="true" />
          {formatNumber(product.quantity)}{' '}
          {coming
            ? 'en camino'
            : product.quantity === 1
              ? 'disponible'
              : 'disponibles'}
        </span>

        <div className="mt-auto space-y-1 pt-1">
          {coming ? (
            <p className="text-xs font-semibold leading-tight text-store-ink-soft">
              Precio: por determinar
            </p>
          ) : (
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                {hasReference ? (
                  <span
                    className="text-[10px] font-medium tabular-nums text-store-ink-faint line-through"
                    title="P. local"
                  >
                    ${formatNumber(referencePrice)}
                  </span>
                ) : null}
                <p className="text-base font-semibold leading-none tabular-nums text-store-price">
                  <span className="mr-0.5 text-[10px] font-medium text-store-ink-muted">
                    $
                  </span>
                  {formatNumber(appPrice)}
                </p>
                {product.priceZelle ? (
                  <p className="text-xs font-semibold leading-none tabular-nums text-store-ink-soft">
                    {formatNumber(product.priceZelle)}{' '}
                    <span className="text-[10px] font-medium text-store-ink-muted">
                      zelle
                    </span>
                  </p>
                ) : null}
              </div>
              <p
                className={
                  hasReference
                    ? 'mt-0.5 text-[9px] font-semibold leading-tight text-store-gain'
                    : 'mt-0.5 text-[9px] font-medium leading-tight text-store-ink-faint'
                }
              >
                Precio en la app
                {hasReference
                  ? ` · Ahorras ${formatCup(savings)} (${savingsPercent}%)`
                  : ''}
              </p>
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
          ) : onBuy ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onBuy(product)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-store-gain px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-store-gain/90"
              >
                <TbShoppingBag size={14} aria-hidden="true" /> Comprar
              </button>
              {whatsappLink ? (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Consultar por WhatsApp"
                  title="Consultar por WhatsApp"
                  className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-store-line bg-store-soft text-store-gain transition hover:text-store-ink"
                >
                  <TbBrandWhatsapp size={15} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          ) : whatsappLink ? (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-store-gain px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-store-gain/90"
            >
              <TbBrandWhatsapp size={14} aria-hidden="true" /> Comprar
            </a>
          ) : (
            <span className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-store-line px-2 py-1.5 text-[11px] font-medium text-store-ink-faint">
              <TbBrandWhatsapp size={14} aria-hidden="true" /> Comprar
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
