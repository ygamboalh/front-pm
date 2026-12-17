import { TbAlertTriangle, TbRefresh } from 'react-icons/tb';
import { useRouteError } from 'react-router-dom';
import Button from '@/shared/components/ui/Button';
import { isChunkLoadError } from '../lazyWithReload';

export default function RouteErrorPage() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-2xl border border-line/80 bg-surface p-6 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/10 text-brand-300 ring-1 ring-inset ring-brand-500/20">
          <TbAlertTriangle size={28} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink">
          {chunkError ? 'La aplicación se actualizó' : 'Algo salió mal'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {chunkError
            ? 'Hay una versión nueva disponible. Recarga la página para continuar.'
            : 'Ocurrió un error inesperado al cargar esta sección. Recarga la página para intentarlo de nuevo.'}
        </p>
        <Button
          className="mt-5 w-full sm:w-auto"
          onClick={() => window.location.reload()}
        >
          <TbRefresh size={20} aria-hidden="true" /> Recargar la página
        </Button>
      </div>
    </div>
  );
}
