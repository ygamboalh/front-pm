import BootSpinner from '@/shared/components/BootSpinner';
import Spinner from '@/shared/components/ui/Spinner';

function StoreRouteFallback() {
  return (
    <div className="min-h-screen bg-store-bg text-store-ink">
      <div className="h-14 border-b border-slate-900/10 bg-[#FFD400]" />
      <div className="mx-auto w-full max-w-md space-y-4 px-4 py-4">
        <span className="block h-10 w-full animate-pulse rounded-lg bg-store-line/80" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-store-line bg-store-surface"
            >
              <span className="block aspect-[4/5] w-full animate-pulse bg-store-line/80" />
              <div className="space-y-2 p-3">
                <span className="block h-2.5 w-20 animate-pulse rounded bg-store-line/80" />
                <span className="block h-4 w-full animate-pulse rounded bg-store-line/80" />
                <span className="block h-4 w-2/3 animate-pulse rounded bg-store-line/80" />
                <span className="mt-3 block h-8 w-24 animate-pulse rounded bg-store-line/80" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AppLoadingFallback() {
  const path = window.location.pathname;
  const isStoreRoute =
    path === '/tienda-online' || path.startsWith('/tienda-online/');

  if (isStoreRoute) {
    return window.__PM_STORE_BOOT__ ? (
      <BootSpinner />
    ) : (
      <StoreRouteFallback />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <Spinner size="lg" className="text-brand-300" label="Cargando aplicación" />
    </div>
  );
}
