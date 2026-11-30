import { forwardRef } from 'react';
import { cn } from '@/shared/lib/cn';

const TONES = {
  default: 'text-ink',
  price: 'text-price font-semibold',
  gain: 'text-gain font-semibold',
  percent: 'text-percent font-semibold',
};

const LIGHT_TONES = {
  default: 'text-store-ink',
  price: 'text-store-price font-semibold',
  gain: 'text-store-gain font-semibold',
  percent: 'text-store-percent font-semibold',
};

const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    icon: Icon,
    iconSize = 27,
    id,
    className,
    tone = 'default',
    variant = 'dark',
    prefix,
    suffix,
    ...props
  },
  ref,
) {
  const inputId = id || props.name;
  const isLight = variant === 'light';
  const tones = isLight ? LIGHT_TONES : TONES;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className={cn(
            'block text-sm font-medium',
            isLight ? 'text-store-ink-soft' : 'text-ink-soft',
          )}
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2',
              isLight ? 'text-store-ink-faint' : 'text-ink-faint',
            )}
            size={iconSize}
          />
        ) : null}

        {prefix ? (
          <span
            className={cn(
              'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium',
              isLight ? 'text-store-ink-faint' : 'text-ink-faint',
            )}
          >
            {prefix}
          </span>
        ) : null}

        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full rounded-lg border px-3 py-2.5 text-sm shadow-sm outline-none transition focus:ring-2',
            isLight
              ? 'border-store-line bg-store-surface text-store-ink placeholder:text-store-ink-faint focus:border-brand-500 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:bg-store-soft'
              : 'border-line bg-surface-raised text-ink placeholder:text-ink-faint focus:border-brand-500 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:bg-surface',
            tones[tone] || tones.default,
            Icon && 'pl-10',
            prefix && 'pl-7',
            suffix && 'pr-12',
            error && 'border-danger/60 focus:border-danger focus:ring-danger/20',
            className,
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />

        {suffix ? (
          <span
            className={cn(
              'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium',
              isLight ? 'text-store-ink-faint' : 'text-ink-faint',
            )}
          >
            {suffix}
          </span>
        ) : null}
      </div>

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

export default Input;
