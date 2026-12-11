import { TbChevronRight, TbSpeakerphone } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

export default function GeneralMessageBanner({
  message,
  variant = 'dark',
  className,
}) {
  const text = String(message ?? '').trim();
  if (!text) return null;

  const isLight = variant === 'store';
  const linksToDiscounts = /\brebajas?\b/i.test(text);

  const classes = cn(
    'flex items-center gap-2.5 rounded-2xl border px-3 py-2',
    isLight
      ? 'border-amber-300 bg-amber-50 text-amber-900 shadow-store-card'
      : 'border-price/30 bg-price/10 text-price',
    linksToDiscounts &&
      'transition hover:border-amber-400 hover:bg-amber-100/80',
    className,
  );

  const content = (
    <>
      <span
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          isLight ? 'bg-amber-200/70' : 'bg-price/15',
        )}
      >
        <TbSpeakerphone size={16} aria-hidden="true" />
      </span>
      <p
        className={cn(
          'min-w-0 whitespace-pre-line break-words text-[11px] font-medium leading-snug',
          isLight ? 'text-amber-900' : 'text-price',
        )}
      >
        {text}
      </p>
      {linksToDiscounts ? (
        <TbChevronRight
          size={18}
          className="ml-auto shrink-0 opacity-70"
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  if (linksToDiscounts) {
    return (
      <Link
        to="/tienda-online#rebajas"
        className={classes}
        aria-label="Ver productos en rebaja"
        title="Ver productos en rebaja"
      >
        {content}
      </Link>
    );
  }

  return (
    <div role="status" className={classes}>
      {content}
    </div>
  );
}
