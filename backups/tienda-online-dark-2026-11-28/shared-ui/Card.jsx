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

export function CardHeader({ title, description, actions, className }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4',
        className,
      )}
    >
      <div>
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-ink-faint">{description}</p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}
