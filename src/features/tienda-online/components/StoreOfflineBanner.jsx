import { TbRefresh, TbWifiOff } from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/formatters';

export default function StoreOfflineBanner({
  offline = false,
  stale = false,
  lastUpdated = null,
  refreshing = false,
  onRetry,
  className,
}) {
  if (!offline && !stale) return null;

  const updatedLabel = lastUpdated ? formatDateTime(lastUpdated) : null;

  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-900 shadow-store-card',
        className,
      )}
    >
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <TbWifiOff size={17} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold leading-snug">
          {offline
            ? 'Sin conexión · Solo puedes ver productos'
            : 'Mostrando catálogo guardado'}
        </p>
        <p className="mt-0.5 text-[10px] leading-snug text-amber-800">
          {offline
            ? 'No puedes comprar, agregar al carrito ni acceder a tu cuenta hasta que vuelvas a conectarte.'
            : 'No se pudo conectar con la tienda. Puedes seguir viendo los productos guardados.'}
        </p>
        {updatedLabel ? (
          <p className="mt-1 text-[9px] font-medium leading-snug text-amber-700">
            Última actualización: {updatedLabel}
          </p>
        ) : null}
      </div>

      {!offline && onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-white/70 px-2 py-1.5 text-[10px] font-semibold text-amber-900 transition hover:bg-white disabled:cursor-wait disabled:opacity-60"
        >
          <TbRefresh size={13} aria-hidden="true" />
          {refreshing ? 'Actualizando…' : 'Reintentar'}
        </button>
      ) : null}
    </div>
  );
}
