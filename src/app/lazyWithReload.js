import { lazy } from 'react';

const CHUNK_RELOAD_KEY = 'pm-chunk-reload-at';
const RELOAD_COOLDOWN_MS = 30 * 1000;

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Failed to load module script/i,
  /Unable to preload CSS/i,
  /Loading chunk [\w-]+ failed/i,
];

export function isChunkLoadError(error) {
  if (!error) return false;
  if (error.name === 'ChunkLoadError') return true;

  const message = String(error.message || error.reason || '');
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

function canAutoReload() {
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);

    if (now - last < RELOAD_COOLDOWN_MS) return false;

    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

/**
 * Envuelve React.lazy para recuperarse cuando un despliegue nuevo elimina los
 * chunks que tenía cargados una pestaña antigua. Si el fallo es de carga de un
 * módulo, recarga la página una sola vez (con un margen de 30 s) para pedir la
 * versión actual. Si no se puede recargar o el error es otro, lo deja pasar
 * para que lo muestre la pantalla de error de la ruta.
 */
export function lazyWithReload(factory) {
  return lazy(() =>
    factory().catch((error) => {
      if (isChunkLoadError(error) && canAutoReload()) {
        window.location.reload();
        return new Promise(() => {});
      }

      throw error;
    }),
  );
}
