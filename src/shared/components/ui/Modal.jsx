import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TbX } from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';

const SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  '2xl': 'sm:max-w-5xl',
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  initialFocusRef,
  variant = 'dark',
  headerActions = null,
}) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();
  const isLight = variant === 'light';

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTarget =
      initialFocusRef?.current ||
      panelRef.current?.querySelector('[data-autofocus]') ||
      panelRef.current;
    focusTarget?.focus?.();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto sm:items-center sm:p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Cerrar"
        onClick={() => closeOnBackdrop && onCloseRef.current?.()}
        className="fixed inset-0 cursor-default bg-black/70 backdrop-blur-sm animate-fade-in"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative max-h-[90vh] w-full animate-scale-in overflow-y-auto rounded-t-2xl shadow-xl outline-none sm:rounded-2xl',
          isLight ? 'bg-store-surface' : 'bg-surface',
          SIZES[size],
        )}
      >
        <div
          className={cn(
            'flex items-start justify-between gap-4 border-b px-5 py-4',
            isLight ? 'border-store-line' : 'border-line',
          )}
        >
          <div className="min-w-0 flex-1">
            {title ? (
              <h2
                id={titleId}
                className={cn(
                  'text-base font-semibold',
                  isLight ? 'text-store-ink' : 'text-ink',
                )}
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p
                id={descriptionId}
                className={cn(
                  'mt-0.5 text-xs',
                  isLight ? 'text-store-ink-muted' : 'text-ink-muted',
                )}
              >
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={() => onCloseRef.current?.()}
              className={cn(
                'rounded-md p-1.5 transition',
                isLight
                  ? 'text-store-ink-faint hover:bg-store-soft hover:text-store-ink-soft'
                  : 'text-ink-faint hover:bg-surface-hover hover:text-ink-soft',
              )}
              aria-label="Cerrar"
            >
              <TbX size={27} />
            </button>
          </div>
        </div>

        <div className="px-5 py-4">{children}</div>

        {footer ? (
          <div
            className={cn(
              'flex flex-wrap justify-end gap-2 border-t px-5 py-3',
              isLight ? 'border-store-line' : 'border-line',
            )}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
