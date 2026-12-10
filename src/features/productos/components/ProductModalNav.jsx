import { TbChevronLeft, TbChevronRight } from 'react-icons/tb';

const NAV_BUTTON =
  'inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-muted';

export default function ProductModalNav({
  position = 0,
  total = 0,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  disabled = false,
}) {
  if (total <= 1 || position <= 0) return null;

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-raised/60 px-1 py-0.5 shadow-sm"
    >
      <button
        type="button"
        className={NAV_BUTTON}
        onClick={onPrev}
        disabled={!hasPrev || disabled}
        aria-label="Producto anterior"
      >
        <TbChevronLeft size={18} />
      </button>
      <span className="px-1 text-[11px] font-medium tabular-nums text-ink-muted">
        {position} de {total}
      </span>
      <button
        type="button"
        className={NAV_BUTTON}
        onClick={onNext}
        disabled={!hasNext || disabled}
        aria-label="Producto siguiente"
      >
        <TbChevronRight size={18} />
      </button>
    </div>
  );
}
