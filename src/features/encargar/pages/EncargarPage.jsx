import { useState } from 'react';
import {
  TbExternalLink,
  TbEye,
  TbEyeOff,
  TbPackage,
  TbPencil,
  TbPhoto,
  TbPlus,
  TbSearch,
  TbTrash,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Badge from '@/shared/components/ui/Badge';
import Spinner from '@/shared/components/ui/Spinner';
import ErrorState from '@/shared/components/ui/ErrorState';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableSkeleton,
} from '@/shared/components/ui/Table';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatNumber, formatUsd } from '@/shared/lib/formatters';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useDisclosure } from '@/shared/hooks/useDisclosure';
import {
  useDeleteEncargar,
  useEncargars,
  useSetEncargarActive,
} from '../hooks';
import EncargarFormModal from '../components/EncargarFormModal';

const COLUMNS = 10;

function ActionIcon({ label, onClick, children, danger = false, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={
        danger
          ? 'rounded-md p-1.5 text-ink-faint transition hover:bg-danger/10 hover:text-danger disabled:cursor-wait disabled:opacity-50'
          : 'rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft disabled:cursor-wait disabled:opacity-50'
      }
    >
      {children}
    </button>
  );
}

export default function EncargarPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const formModal = useDisclosure();
  const deleteDialog = useDisclosure();
  const encargarsQuery = useEncargars({ search: debouncedSearch });
  const deleteEncargar = useDeleteEncargar();
  const setActive = useSetEncargarActive();

  const items = encargarsQuery.data?.items ?? [];
  const total = encargarsQuery.data?.total ?? items.length;

  const openCreate = () => {
    setEditing(null);
    formModal.open();
  };

  const openEdit = (item) => {
    setEditing(item);
    formModal.open();
  };

  const requestDelete = (item) => {
    setSelected(item);
    deleteDialog.open();
  };

  const confirmDelete = async () => {
    if (!selected) return;

    try {
      await deleteEncargar.mutateAsync(selected.documentId);
      toast.success('Encargar eliminado');
      deleteDialog.close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar el encargar'));
    }
  };

  const toggleActive = async (item) => {
    try {
      await setActive.mutateAsync({
        documentId: item.documentId,
        isActive: item.isActive === false,
      });
      toast.success(
        item.isActive === false
          ? 'Encargar visible en la tienda'
          : 'Encargar oculto de la tienda',
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el encargar'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catálogo"
        title="Encargar"
        description="Productos de otras tiendas que los clientes pueden encargar desde la tienda online."
        actions={
          <Button onClick={openCreate}>
            <TbPlus size={26} /> Nuevo encargar
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <Input
            icon={TbSearch}
            placeholder="Buscar por producto, categoría, tienda o descripción"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar encargar"
          />
          <div className="flex items-center justify-between gap-3 md:justify-end">
            <p className="text-xs text-ink-muted">
              <span className="font-semibold text-ink-soft">
                {formatNumber(total)}
              </span>{' '}
              {total === 1 ? 'producto' : 'productos'}
            </p>
            {encargarsQuery.isFetching && !encargarsQuery.isLoading ? (
              <Spinner size="sm" className="text-brand-500" label="Actualizando" />
            ) : null}
          </div>
        </div>
      </Card>

      <Card>
        {encargarsQuery.isError ? (
          <ErrorState
            title="No se pudieron cargar los encargar"
            error={encargarsQuery.error}
            onRetry={encargarsQuery.refetch}
          />
        ) : (
          <Table className="[&_th]:px-3 [&_td]:px-3">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Imagen</TableHeaderCell>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Categoría</TableHeaderCell>
                <TableHeaderCell>Tienda</TableHeaderCell>
                <TableHeaderCell align="right">Precio tienda</TableHeaderCell>
                <TableHeaderCell align="right">Precio final</TableHeaderCell>
                <TableHeaderCell align="right">Peso</TableHeaderCell>
                <TableHeaderCell align="right">Entrega</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell align="right">Acciones</TableHeaderCell>
              </TableRow>
            </TableHead>

            {encargarsQuery.isLoading ? (
              <TableSkeleton rows={5} columns={COLUMNS} />
            ) : (
              <TableBody>
                {items.length === 0 ? (
                  <TableEmpty
                    colSpan={COLUMNS}
                    icon={debouncedSearch ? TbSearch : TbPackage}
                    title={
                      debouncedSearch
                        ? 'Sin resultados para esa búsqueda'
                        : 'Todavía no hay productos para encargar'
                    }
                    description={
                      debouncedSearch
                        ? 'Prueba con otro nombre de producto, categoría o tienda.'
                        : 'Crea el primero con un enlace de Shein, Temu, Amazon u otra tienda y sube una imagen.'
                    }
                  >
                    {debouncedSearch ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setSearch('')}
                      >
                        Quitar búsqueda
                      </Button>
                    ) : (
                      <Button size="sm" onClick={openCreate}>
                        <TbPlus size={24} /> Crear encargar
                      </Button>
                    )}
                  </TableEmpty>
                ) : (
                  items.map((item) => {
                    const thumbnail = resolveMediaThumbnail(
                      item.productImage,
                      'thumbnail',
                    );
                    const active = item.isActive !== false;
                    const toggling =
                      setActive.isPending &&
                      setActive.variables?.documentId === item.documentId;

                    return (
                      <TableRow key={item.documentId}>
                        <TableCell>
                          {thumbnail ? (
                            <img
                              src={thumbnail}
                              alt={item.productName || 'Producto por encargar'}
                              className="h-11 w-11 rounded-lg object-cover ring-1 ring-line"
                            />
                          ) : (
                            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-raised text-ink-faint">
                              <TbPhoto size={24} aria-hidden="true" />
                            </span>
                          )}
                        </TableCell>

                        <TableCell>
                          <p className="max-w-[280px] truncate font-medium text-ink">
                            {item.productName || 'Producto sin nombre'}
                          </p>
                          {item.productDescription ? (
                            <p className="max-w-[280px] truncate text-xs text-ink-muted">
                              {item.productDescription}
                            </p>
                          ) : null}
                        </TableCell>

                        <TableCell>
                          {item.category ? (
                            <Badge variant="neutral">{item.category}</Badge>
                          ) : (
                            <span className="text-xs text-ink-faint">—</span>
                          )}
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-xs text-ink-muted">
                          {item.shopName || '—'}
                        </TableCell>

                        <TableCell
                          align="right"
                          className="whitespace-nowrap text-xs font-medium tabular-nums text-price"
                        >
                          {formatUsd(item.shopPrice)}
                        </TableCell>

                        <TableCell
                          align="right"
                          className="whitespace-nowrap font-semibold tabular-nums !text-price"
                        >
                          {formatCup(item.finalPrice)}
                        </TableCell>

                        <TableCell
                          align="right"
                          className="whitespace-nowrap text-xs tabular-nums text-ink-muted"
                        >
                          {formatNumber(item.weight)} lb
                        </TableCell>

                        <TableCell
                          align="right"
                          className="whitespace-nowrap text-xs tabular-nums text-ink-muted"
                        >
                          {formatNumber(item.deliveredTime)} días
                        </TableCell>

                        <TableCell>
                          <Badge variant={active ? 'success' : 'neutral'}>
                            {active ? 'Visible' : 'Oculto'}
                          </Badge>
                        </TableCell>

                        <TableCell align="right">
                          <div className="flex justify-end gap-1">
                            <ActionIcon
                              label={`Editar ${item.productName || 'encargar'}`}
                              onClick={() => openEdit(item)}
                            >
                              <TbPencil size={17} />
                            </ActionIcon>
                            <ActionIcon
                              label={
                                active
                                  ? 'Ocultar de la tienda'
                                  : 'Mostrar en la tienda'
                              }
                              onClick={() => toggleActive(item)}
                              danger={active}
                              disabled={toggling}
                            >
                              {active ? (
                                <TbEyeOff size={17} />
                              ) : (
                                <TbEye size={17} />
                              )}
                            </ActionIcon>
                            <ActionIcon
                              label={`Eliminar ${item.productName || 'encargar'}`}
                              onClick={() => requestDelete(item)}
                              danger
                            >
                              <TbTrash size={17} />
                            </ActionIcon>
                            {item.productLink ? (
                              <a
                                href={item.productLink}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Abrir enlace original"
                                title="Abrir enlace original"
                                className="rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft"
                              >
                                <TbExternalLink size={17} />
                              </a>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            )}
          </Table>
        )}
      </Card>

      <EncargarFormModal
        open={formModal.isOpen}
        onClose={formModal.close}
        encargar={editing}
      />

      <ConfirmDialog
        open={deleteDialog.isOpen}
        onClose={deleteDialog.close}
        onConfirm={confirmDelete}
        title="Eliminar encargar"
        description={`Vas a eliminar ${
          selected?.productName || 'este producto'
        } de la lista de encargar. También desaparecerá de la tienda online. Esta acción no se puede deshacer.`}
        confirmLabel="Sí, eliminar"
        loading={deleteEncargar.isPending}
      />
    </div>
  );
}
