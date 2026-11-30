import { cn } from '@/shared/lib/cn';

export default function PageHeader({ eyebrow, description, actions, className }) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 pb-1',
        className,
      )}
    >
      <div>
        {eyebrow ? (
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {eyebrow}
          </p>
        ) : null}
        {description ? (
          <p className={cn('text-sm text-ink-muted', eyebrow && 'mt-1')}>
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
