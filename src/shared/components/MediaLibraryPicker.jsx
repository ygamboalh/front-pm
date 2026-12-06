import { useEffect, useMemo, useState } from 'react';
import { TbCheck, TbFolder, TbPhoto, TbSearch } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Spinner from '@/shared/components/ui/Spinner';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { useDebounce } from '@/shared/hooks/useDebounce';
import {
  useLibraryFiles,
  useLibraryFolders,
  LIBRARY_PAGE_SIZE,
} from '@/shared/hooks/useMediaLibrary';
import { cn } from '@/shared/lib/cn';

/**
 * Nombres legibles para las carpetas de la Media Library. Las rutas son las
 * que devuelve Strapi (`folderPath`), por ejemplo `/2`.
 */
const FOLDER_LABELS = {
  '/1': 'API Uploads',
  '/2': 'products',
  '/3': 'encargos',
  '/4': 'tax',
  '/5': 'profile',
  '/6': 'resource',
  '/7': 'imports',
};

function folderLabel(path) {
  return FOLDER_LABELS[path] || `Carpeta ${path}`;
}

function fileLabel(file) {
  return file?.alternativeText || file?.caption || file?.name || 'Imagen';
}

/**
 * Selector de imágenes existentes en la Media Library.
 *
 * No sube nada: devuelve las imágenes elegidas para que el formulario las
 * envíe como `keepImageIds`. Así se evita duplicar archivos en el servidor.
 */
export default function MediaLibraryPicker({
  open,
  onClose,
  onConfirm,
  selectedIds = [],
  maxSelectable = 3,
  defaultFolder = '',
}) {
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState(defaultFolder);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState([]);

  const debouncedSearch = useDebounce(search, 350);

  const filesQuery = useLibraryFiles({
    page,
    search: debouncedSearch,
    folder,
    enabled: open,
  });

  const foldersQuery = useLibraryFolders({ enabled: open });

  // Al abrir, partimos de lo que ya tiene el producto.
  useEffect(() => {
    if (open) {
      setPicked([]);
      setSearch('');
      setFolder(defaultFolder);
      setPage(1);
    }
  }, [open, defaultFolder]);

  // Volver a la primera página al cambiar los filtros.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, folder]);

  const items = filesQuery.data?.items ?? [];
  const total = filesQuery.data?.total ?? 0;
  const pageCount = filesQuery.data?.pageCount ?? 1;

  const alreadySelected = useMemo(
    () => new Set(selectedIds.map((id) => Number(id))),
    [selectedIds],
  );

  const selectedCount = alreadySelected.size + picked.length;
  const remaining = Math.max(0, maxSelectable - selectedCount);
  // Slots libres sin contar lo elegido en esta sesión (para el toggle).
  const availableSlots = Math.max(0, maxSelectable - alreadySelected.size);

  const toggle = (file) => {
    if (alreadySelected.has(file.id)) return;

    setPicked((current) => {
      const exists = current.some((item) => item.id === file.id);
      if (exists) return current.filter((item) => item.id !== file.id);
      if (current.length >= availableSlots) return current;
      return [...current, file];
    });
  };

  const confirm = () => {
    if (picked.length === 0) {
      onClose();
      return;
    }
    onConfirm(picked);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Elegir de la biblioteca"
      description="Selecciona imágenes que ya están en Strapi. No se vuelven a subir."
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={confirm} disabled={picked.length === 0}>
            {picked.length === 0
              ? 'Añadir imágenes'
              : `Añadir ${picked.length} ${picked.length === 1 ? 'imagen' : 'imágenes'}`}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="min-w-0 flex-1">
            <Input
              type="search"
              placeholder="Buscar por nombre…"
              icon={TbSearch}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar imágenes"
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-line bg-surface-raised px-3 py-2">
            <TbFolder size={20} className="shrink-0 text-ink-faint" aria-hidden="true" />
            <select
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              aria-label="Filtrar por carpeta"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
            >
              <option value="">Todas las carpetas</option>
              {(foldersQuery.data ?? []).map((path) => (
                <option key={path} value={path}>
                  {folderLabel(path)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
          <TbPhoto size={18} aria-hidden="true" />
          {total} {total === 1 ? 'imagen' : 'imágenes'}
          {debouncedSearch ? ` para «${debouncedSearch}»` : ''}
          {folder ? ` en ${folderLabel(folder)}` : ''} · puedes añadir {remaining}
        </p>

        {filesQuery.isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="lg" label="Cargando biblioteca" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas/30 text-center">
            <TbPhoto size={32} className="text-ink-faint" aria-hidden="true" />
            <p className="text-sm text-ink-muted">
              No hay imágenes
              {debouncedSearch ? ` para «${debouncedSearch}»` : ' en esta carpeta'}.
            </p>
          </div>
        ) : (
          <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-6">
            {items.map((file) => {
              const isAlready = alreadySelected.has(file.id);
              const isPicked = picked.some((item) => item.id === file.id);
              const isDisabled = isAlready || (!isPicked && remaining === 0);

              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => toggle(file)}
                  disabled={isDisabled}
                  title={fileLabel(file)}
                  aria-pressed={isPicked}
                  className={cn(
                    'group relative aspect-square overflow-hidden rounded-lg ring-1 transition',
                    isPicked
                      ? 'ring-2 ring-brand-500'
                      : 'ring-line hover:ring-brand-500/60',
                    isDisabled && 'cursor-not-allowed opacity-40',
                  )}
                >
                  <img
                    src={resolveMediaThumbnail(file, 'thumbnail')}
                    alt={fileLabel(file)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />

                  {isAlready ? (
                    <span className="absolute inset-x-0 bottom-0 bg-canvas-deep/85 px-1 py-0.5 text-[9px] font-medium text-white">
                      Ya añadida
                    </span>
                  ) : null}

                  {isPicked ? (
                    <span className="absolute right-1 top-1 rounded-full bg-brand-500 p-0.5 text-white shadow">
                      <TbCheck size={14} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}

        {pageCount > 1 ? (
          <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
            <Button
              variant="secondary"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || filesQuery.isFetching}
            >
              Anterior
            </Button>
            <span className="text-[11px] text-ink-muted">
              Página {page} de {pageCount}
            </span>
            <Button
              variant="secondary"
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              disabled={page >= pageCount || filesQuery.isFetching}
            >
              Siguiente
            </Button>
          </div>
        ) : null}

        {filesQuery.isError ? (
          <p className="text-xs font-medium text-danger">
            No se pudo cargar la biblioteca. Revisa tu sesión e inténtalo de nuevo.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

export { LIBRARY_PAGE_SIZE };
