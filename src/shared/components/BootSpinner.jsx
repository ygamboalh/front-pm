import { useEffect } from 'react';
import { cn } from '@/shared/lib/cn';

export default function BootSpinner({
  className,
  label = 'Cargando aplicación',
}) {
  useEffect(
    () => () => {
      window.__PM_STORE_BOOT__ = false;
      document.documentElement.classList.remove('pm-store-boot');
    },
    [],
  );

  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'fixed inset-0 z-[9998] flex items-center justify-center bg-[#FFD400]',
        className,
      )}
    >
      <div className="relative inline-flex h-[min(72vw,18rem)] w-[min(72vw,18rem)] items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ping rounded-full bg-pink-500 [animation-duration:1s] [animation-timing-function:cubic-bezier(0,0,0.2,1)]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-pulse rounded-full bg-pink-500/25 [animation-duration:2s] [animation-timing-function:cubic-bezier(0.4,0,0.6,1)]"
        />
        <img
          src="/splash.png"
          alt=""
          width="288"
          height="288"
          className="relative z-10 h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
