import { TbCheck } from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';
import { ORDER_DELIVERY_STEPS } from '../api';

export default function OrderProgress({ status, className }) {
  const currentIndex = ORDER_DELIVERY_STEPS.indexOf(status);
  if (currentIndex < 0) return null;

  return (
    <ol
      className={cn('mt-2 grid grid-cols-4 gap-1.5', className)}
      aria-label={`Progreso del pedido: ${status}`}
    >
      {ORDER_DELIVERY_STEPS.map((step, index) => {
        const completed = index < currentIndex;
        const active = index === currentIndex;

        return (
          <li key={step} className="min-w-0">
            <span
              className={cn(
                'block h-1 rounded-full',
                completed || active ? 'bg-store-gain' : 'bg-store-soft',
              )}
            />
            <span
              className={cn(
                'mt-1 flex min-w-0 items-center gap-0.5 text-[9px] leading-tight',
                active
                  ? 'font-semibold text-store-ink'
                  : completed
                    ? 'text-store-ink-soft'
                    : 'text-store-ink-faint',
              )}
            >
              {completed ? (
                <TbCheck
                  size={10}
                  className="shrink-0 text-store-gain"
                  aria-hidden="true"
                />
              ) : null}
              <span className="truncate">{step}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
