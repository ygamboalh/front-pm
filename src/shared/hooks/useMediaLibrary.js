import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchLibraryFiles,
  fetchLibraryFolders,
  LIBRARY_PAGE_SIZE,
} from '@/shared/api/mediaLibrary';

/**
 * Archivos de la Media Library paginados.
 *
 * Sólo consulta cuando `enabled` es true (el selector abierto), para no
 * descargar la biblioteca en cada apertura del formulario.
 */
export function useLibraryFiles({ page = 1, search = '', folder = '', enabled = true }) {
  return useQuery({
    queryKey: ['media-library', 'files', { page, search, folder }],
    queryFn: () => fetchLibraryFiles({ page, search, folder }),
    enabled,
    // Evita el parpadeo al cambiar de página o escribir en el buscador.
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

/** Carpetas de la biblioteca, para el filtro del selector. */
export function useLibraryFolders({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['media-library', 'folders'],
    queryFn: fetchLibraryFolders,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export { LIBRARY_PAGE_SIZE };
