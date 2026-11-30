import { useEffect, useRef, useState } from 'react';
import { TbCheck, TbFilter, TbLayoutGrid, TbX } from 'react-icons/tb';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/formatters';

export default function StoreCategoryFab({
  categories,
  value,
  onChange,
  counts = {},
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const select = (next) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6"
    >
      {open ? (
        <div className="mb-3 w-64 max-h-[min(70vh,26rem)] overflow-y-auto rounded-2xl border border-store-line bg-store-surface p-2 shadow-2xl animate-scale-in">
          <div className="flex items-center justify-between px-2 pb-1.5 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-store-ink-faint">
              Categorías
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar categorías"
              className="rounded-md p-1 text-store-ink-faint transition hover:bg-store-soft hover:text-store-ink-soft"
            >
              <TbX size={21} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => select('')}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
              value === ''
                ? 'bg-brand-50 font-semibold text-brand-700'
                : 'text-store-ink-soft hover:bg-store-soft hover:text-store-ink',
            )}
          >
            <TbLayoutGrid size={23} aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">Todas</span>
            {value === '' ? <TbCheck size={21} aria-hidden="true" /> : null}
          </button>

          <ul className="mt-1 space-y-0.5">
            {categories.map((category) => {
              const active = category === value;

              return (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => select(active ? '' : category)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
                      active
                        ? 'bg-brand-50 font-semibold text-brand-700'
                        : 'text-store-ink-soft hover:bg-store-soft hover:text-store-ink',
                    )}
                  >
                    <CategoryIcon category={category} size={23} />
                    <span className="min-w-0 flex-1 truncate">{category}</span>
                    {counts[category] ? (
                      <span className="text-[10px] tabular-nums text-store-ink-faint">
                        {formatNumber(counts[category])}
                      </span>
                    ) : null}
                    {active ? <TbCheck size={21} aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={value ? `Filtrar por categoría: ${value}` : 'Filtrar por categoría'}
        className={cn(
          'inline-flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition',
          value
            ? 'bg-brand-500 text-white ring-2 ring-brand-300/40 hover:bg-brand-400'
            : 'bg-brand-600 text-white hover:bg-brand-500',
        )}
      >
        {value ? (
          <CategoryIcon category={value} size={30} />
        ) : (
          <TbFilter size={30} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
