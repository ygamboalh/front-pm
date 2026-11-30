import { forwardRef } from 'react';
import { cn } from '@/shared/lib/cn';

const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    hint,
    id,
    className,
    rows = 3,
    variant = 'dark',
    ...props
  },
  ref,
) {
  const textareaId = id || props.name;
  const isLight = variant === 'light';

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={textareaId}
          className={cn(
            'block text-sm font-medium',
            isLight ? 'text-store-ink-soft' : 'text-ink-soft',
          )}
        >
          {label}
        </label>
      ) : null}

      <textarea
        id={textareaId}
        ref={ref}
        rows={rows}
        className={cn(
          'w-full resize-y rounded-lg border px-3 py-2.5 text-sm shadow-sm outline-none transition focus:ring-2 disabled:cursor-not-allowed',
          isLight
            ? 'border-store-line bg-store-surface text-store-ink placeholder:text-store-ink-faint focus:border-brand-500 focus:ring-brand-500/15 disabled:bg-store-soft'
            : 'border-line bg-surface-raised text-ink placeholder:text-ink-faint focus:border-brand-500 focus:ring-brand-500/20 disabled:bg-surface',
          error && 'border-danger/60 focus:border-danger focus:ring-danger/20',
          className,
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />

      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : hint ? (
        <p
          className={cn(
            'text-xs',
            isLight ? 'text-store-ink-muted' : 'text-ink-muted',
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Textarea;
