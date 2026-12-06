import { strapiClient } from './strapiClient';

/**
 * Acceso a la Media Library de Strapi (`plugin::upload`).
 *
 * Sirve para elegir una imagen que YA existe en la biblioteca, en lugar de
 * volver a subirla. Al guardar el producto solo se envía su `id`, así que no
 * se crea ningún archivo nuevo ni se duplica el espacio en disco.
 */

/** Tamaño de página del selector. */
export const LIBRARY_PAGE_SIZE = 24;

/**
 * Lista archivos de la biblioteca, paginados y filtrables.
 *
 * @param {object} params
 * @param {number} [params.page=1]
 * @param {string} [params.search]  Texto a buscar en el nombre.
 * @param {string} [params.folder]  Ruta de carpeta, ej. '/2'.
 * @param {string} [params.mime]    Prefijo de MIME, ej. 'image/'.
 */
export async function fetchLibraryFiles({
  page = 1,
  search = '',
  folder = '',
  mime = 'image/',
} = {}) {
  const params = {
    'pagination[page]': page,
    'pagination[pageSize]': LIBRARY_PAGE_SIZE,
    'pagination[withCount]': true,
    sort: 'createdAt:desc',
  };

  const term = String(search ?? '').trim();
  if (term) {
    params['filters[name][$containsi]'] = term;
  }

  if (folder) {
    params['filters[folderPath][$eq]'] = folder;
  }

  if (mime) {
    params['filters[mime][$startsWith]'] = mime;
  }

  const { data } = await strapiClient.get('/api/upload/files/page', { params });

  const meta = data?.meta?.pagination ?? {};

  return {
    items: Array.isArray(data?.data) ? data.data : [],
    page: Number(meta.page) || page,
    pageCount: Number(meta.pageCount) || 1,
    total: Number(meta.total) || 0,
  };
}

/**
 * Carpetas disponibles en la biblioteca. En el content API de Strapi 5 no hay
 * endpoint público de carpetas, así que se derivan de los archivos cargados.
 */
export async function fetchLibraryFolders() {
  const first = await fetchLibraryFiles({ page: 1 });

  if (first.total <= LIBRARY_PAGE_SIZE) {
    return uniqueFolders(first.items);
  }

  const pageCount = Math.min(first.pageCount, 12);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      fetchLibraryFiles({ page: index + 2 }).catch(() => ({ items: [] })),
    ),
  );

  const all = rest.reduce(
    (acc, result) => acc.concat(result.items ?? []),
    [...first.items],
  );

  return uniqueFolders(all);
}

function uniqueFolders(items) {
  const paths = new Set();

  for (const item of items) {
    const path = item?.folderPath;
    if (path) paths.add(path);
  }

  return [...paths].sort();
}
