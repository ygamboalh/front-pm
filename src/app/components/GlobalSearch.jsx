import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TbSearch } from 'react-icons/tb';
import { NAV_GROUPS } from '../navigation';
import { cn } from '@/shared/lib/cn';

const PAGES = NAV_GROUPS.flatMap((group) =>
  group.items
    .filter((item) => !item.newTab)
    .map((item) => ({ ...item, group: group.label })),
);

export default function GlobalSearch() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return PAGES.slice(0, 7);

    return PAGES.filter(
      (page) =>
        page.label.toLowerCase().includes(term) ||
        page.group.toLowerCase().includes(term),
    ).slice(0, 7);
  }, [query]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const goTo = (page) => {
    if (!page) return;
    navigate(page.to);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <TbSearch
        size={24}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            goTo(results[0]);
          }
        }}
        placeholder="Buscar en el panel…"
        aria-label="Buscar en el panel"
        className="h-10 w-56 rounded-xl border border-line bg-surface-raised pl-9 pr-14 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 lg:w-72"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-faint lg:block">
        ⌘K
      </span>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-2xl animate-scale-in">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-ink-muted">
              Sin resultados para “{query.trim()}”.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((page) => {
                const Icon = page.icon;
                return (
                  <li key={page.to}>
                    <button
                      type="button"
                      onClick={() => goTo(page)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink-soft transition hover:bg-surface-hover hover:text-ink',
                      )}
                    >
                      <Icon size={26} aria-hidden="true" className="shrink-0 text-ink-faint" />
                      <span className="min-w-0 flex-1 truncate">{page.label}</span>
                      <span className="text-[10px] uppercase tracking-wide text-ink-faint">
                        {page.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
