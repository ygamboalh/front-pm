import { cn } from '@/shared/lib/cn';

export default function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-2xl border border-line/80 bg-surface shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, description, actions, below, className }) {
  return (
    <div className={cn('border-b border-line/70 px-5 py-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs text-ink-faint">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {below ? <div className="mt-3">{below}</div> : null}
    </div>
  );
}
