import {
  TbBrandWhatsapp,
  TbBuildingBank,
  TbPackages,
  TbPhoto,
  TbPlayerPlayFilled,
  TbTruckDelivery,
  TbZoomIn,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { buildWhatsAppLink, getYouTubeId, resolveStoreImage } from '../api';

export default function StoreProductCard({
  product,
  whatsappNumber,
  transferPercent = 0,
  onWatchVideo,
  onViewImage,
}) {
  const coming = product.status === 'coming';
  const image = resolveStoreImage(product.image);
  const whatsappLink = coming ? null : buildWhatsAppLink(whatsappNumber, product);
  const hasVideo = Boolean(getYouTubeId(product.videoUrl));

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-500/40">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-raised">
        {image ? (
          <button
            type="button"
            onClick={() => onViewImage?.(product)}
            className="block h-full w-full cursor-zoom-in"
            aria-label={`Ver imagen ampliada de ${product.description}`}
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
          </button>
        ) : (
          <span className="flex h-full w-full items-center justify-center text-ink-faint">
            <TbPhoto size={51} aria-hidden="true" />
          </span>
        )}

        <span className="absolute left-3 top-3 inline-flex rounded-full bg-canvas/90 p-0.5 shadow-sm backdrop-blur-sm">
          <Badge variant={coming ? 'warning' : 'success'}>
            {coming ? 'Próximamente' : 'Disponible'}
          </Badge>
        </span>

        {product.quantity > 1 ? (
          <span
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-canvas/90 px-2.5 py-1 text-[10px] font-semibold text-ink-soft shadow-sm backdrop-blur-sm"
            title={`${formatNumber(product.quantity)} unidades disponibles`}
          >
            <TbPackages size={18} aria-hidden="true" />
            {formatNumber(product.quantity)} disponibles
          </span>
        ) : null}

        {image ? (
          <button
            type="button"
            onClick={() => onViewImage?.(product)}
            aria-label={`Ver imagen ampliada de ${product.description}`}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-canvas/85 px-2.5 py-1.5 text-[11px] font-medium text-ink-soft shadow-sm backdrop-blur-sm transition hover:bg-canvas hover:text-ink"
          >
            <TbZoomIn size={21} aria-hidden="true" /> Ampliar
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-ink-faint">
          <CategoryIcon category={product.category} size={18} />
          {product.category}
        </p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
          {product.description}
        </h3>

        {coming ? null : (
          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-gain">
            <TbTruckDelivery size={20} aria-hidden="true" />
            Disponible con mensajería
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-ink-faint">Precio</p>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="text-lg font-semibold tabular-nums text-price">
                <span className="mr-0.5 text-xs font-medium text-ink-muted">$</span>
                {formatNumber(product.price)}
              </p>
              {product.priceZelle ? (
                <p className="text-sm font-semibold tabular-nums text-ink-soft">
                  {formatNumber(product.priceZelle)}{' '}
                  <span className="text-[11px] font-medium text-ink-muted">zelle</span>
                </p>
              ) : null}
            </div>
            {transferPercent > 0 ? (
              <p
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-percent"
                title={`${transferPercent}% aceptado por pago con transferencia`}
              >
                <TbBuildingBank size={15} aria-hidden="true" />
                Transferencia {transferPercent}%
              </p>
            ) : null}
          </div>

          {coming ? (
            <span className="text-[11px] font-medium text-price">A la venta pronto</span>
          ) : whatsappLink ? (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gain px-3 py-2 text-xs font-semibold text-canvas-deep transition hover:bg-gain/90"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" /> Comprar
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-faint">
              <TbBrandWhatsapp size={15} aria-hidden="true" /> Comprar
            </span>
          )}
        </div>

        {hasVideo ? (
          <button
            type="button"
            onClick={() => onWatchVideo?.(product)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-raised px-3 py-2 text-xs font-medium text-ink-soft transition hover:border-brand-500/40 hover:bg-surface-hover hover:text-ink"
          >
            <TbPlayerPlayFilled size={20} aria-hidden="true" /> Ver video
          </button>
        ) : null}
      </div>
    </article>
  );
}
