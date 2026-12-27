import { useEffect, useMemo, useState } from 'react';
import {
  TbBasket,
  TbEye,
  TbLock,
  TbLockOpen,
  TbPencil,
  TbPlus,
  TbTrash,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Button from '@/shared/components/ui/Button';
import Select from '@/shared/components/ui/Select';
import Badge from '@/shared/components/ui/Badge';
import Pagination from '@/shared/components/ui/Pagination';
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
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDate, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { PURCHASE_TYPE_LABELS } from '@/shared/lib/constants';
import { useDisclosure } from '@/shared/hooks/useDisclosure';
import { useConfiguration } from '@/features/configuracion/hooks';
import { getShoppingCode, normalizeShoppingType } from '../api';
import {
  useDeleteShopping,
  useShoppings,
  useShoppingProductStats,
  useToggleShoppingClosed,
} from '../hooks';
import ProductPurchaseFormModal from '../components/ProductPurchaseFormModal';
import ShoppingDetailModal from '../components/ShoppingDetailModal';

const PAGE_SIZE = 10;
const COLUMNS = 9;
const STATUS_OPTIONS = [
  { value: '', label: 'Todas las compras' },
  { value: 'false', label: 'Abiertas' },
  { value: 'true', label: 'Cerradas' },
];

function ActionIcon({ label, onClick, children, danger = false, disabled = false, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={title || label}
      className={
        disabled
          ? 'cursor-not-allowed rounded-md p-1.5 text-ink-faint opacity-40'
          : danger
            ? 'rounded-md p-1.5 text-ink-faint transition hover:bg-danger/10 hover:text-danger'
            : 'rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft'
      }
    >
      {children}
    </button>
  );
}

export default function MisComprasPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const formModal = useDisclosure();
  const detailModal = useDisclosure();
  const deleteDialog = useDisclosure();

  const configurationQuery = useConfiguration();
  const filters = useMemo(
    () => ({ page, pageSize: PAGE_SIZE, isClosed: status, productPurchases: true }),
    [page, status],
  );
  const shoppingsQuery = useShoppings(filters);
  const toggleClosed = useToggleShoppingClosed();
  const deleteShopping = useDeleteShopping();

  const items = useMemo(
    () => shoppingsQuery.data?.items ?? [],
    [shoppingsQuery.data],
  );
  const meta = shoppingsQuery.data?.meta ?? { page: 1, pageCount: 1, total: 0 };
  const shoppingDocumentIds = useMemo(
    () => items.map((shopping) => shopping.documentId).filter(Boolean),
    [items],
  );
  const productStatsQuery = useShoppingProductStats(shoppingDocumentIds);
  const productStats = productStatsQuery.data ?? {};

  useEffect(() => {
    setPage(1);
  }, [status]);

  const openCreate = () => {
    setEditing(null);
    formModal.open();
  };

  const openDetail = (shopping) => {
    setSelected(shopping);
    detailModal.open();
  };

  const openEdit = (shopping) => {
    detailModal.close();
    setEditing(shopping);
    formModal.open();
  };

  const requestDelete = (shopping) => {
    detailModal.close();
    setDeleteTarget(shopping);
    deleteDialog.open();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteShopping.mutateAsync(deleteTarget.documentId);
      toast.success('Compra eliminada');
      deleteDialog.close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar la compra'));
    }
  };

  const handleToggleClosed = async (shopping) => {
    if (!shopping) return;

    try {
      await toggleClosed.mutateAsync({
        documentId: shopping.documentId,
        isClosed: !shopping.isClosed,
        oldId: shopping.id,
      });
      toast.success(shopping.isClosed ? 'Compra reabierta' : 'Compra cerrada');
      detailModal.close();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo actualizar la compra'),
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Mis compras"
        description="Compras de productos para seguir su inversión, recuperación y resultados."
        actions={
          <Button onClick={openCreate}>
            <TbPlus size={26} /> Nueva compra
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:max-w-xs">
          <Select
            aria-label="Filtrar mis compras por estado"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Listado de mis compras"
          description={`${formatNumber(meta.total)} compras registradas`}
          actions={
            shoppingsQuery.isFetching && !shoppingsQuery.isLoading ? (
              <Spinner size="sm" className="text-brand-500" label="Actualizando" />
            ) : null
          }
        />

        {shoppingsQuery.isError ? (
          <ErrorState
            title="No se pudieron cargar tus compras"
            error={shoppingsQuery.error}
            onRetry={shoppingsQuery.refetch}
          />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Compra</TableHeaderCell>
                <TableHeaderCell>Fecha</TableHeaderCell>
                <TableHeaderCell>Tipo</TableHeaderCell>
                <TableHeaderCell align="right">Productos</TableHeaderCell>
                <TableHeaderCell align="right">Invertido</TableHeaderCell>
                <TableHeaderCell align="right">Recuperado</TableHeaderCell>
                <TableHeaderCell align="right">Falta</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell align="right">Acciones</TableHeaderCell>
              </TableRow>
            </TableHead>

            {shoppingsQuery.isLoading ? (
              <TableSkeleton rows={5} columns={COLUMNS} />
            ) : (
              <TableBody>
                {items.length === 0 ? (
                  <TableEmpty
                    colSpan={COLUMNS}
                    icon={TbBasket}
                    title={
                      status
                        ? 'Sin compras con ese filtro'
                        : 'Todavía no hay compras'
                    }
                    description={
                      status
                        ? 'Cambia el filtro para ver otras compras.'
                        : 'Crea una compra para agrupar productos y seguir su recuperación.'
                    }
                  >
                    {!status ? (
                      <Button size="sm" onClick={openCreate}>
                        <TbPlus size={24} /> Nueva compra
                      </Button>
                    ) : null}
                  </TableEmpty>
                ) : (
                  items.map((shopping) => {
                    const stats = productStats[shopping.documentId] ?? {
                      count: 0,
                      totalCost: 0,
                      recovered: 0,
                    };
                    const missing = Math.max(
                      0,
                      (Number(stats.totalCost) || 0) -
                        (Number(stats.recovered) || 0),
                    );
                    const percent =
                      Number(stats.totalCost) > 0
                        ? Math.round(
                            ((Number(stats.recovered) || 0) /
                              Number(stats.totalCost)) *
                              100,
                          )
                        : null;
                    const productCount = Number(stats.count) || 0;
                    const canToggle =
                      shopping.isClosed || productCount > 0;

                    return (
                      <TableRow
                        key={shopping.documentId || shopping.id}
                        className={cn(
                          !shopping.isClosed &&
                            'bg-danger/10 hover:bg-danger/15',
                        )}
                      >
                        <TableCell className="font-medium text-ink">
                          {getShoppingCode(shopping)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-ink-muted">
                          {formatDate(shopping.shoppingCreatedAt)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              normalizeShoppingType(shopping) === 'local'
                                ? 'percent'
                                : 'neutral'
                            }
                          >
                            {PURCHASE_TYPE_LABELS[normalizeShoppingType(shopping)]}
                          </Badge>
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {formatNumber(productCount)}
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {formatCup(stats.totalCost)}
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          <span className="font-semibold !text-gain">
                            {formatCup(stats.recovered)}
                          </span>
                          {percent !== null ? (
                            <p className="text-[10px] font-medium text-percent">
                              {percent}%
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell align="right" className="tabular-nums">
                          {formatCup(missing)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={shopping.isClosed ? 'neutral' : 'danger'}>
                            {shopping.isClosed ? 'Cerrada' : 'Abierta'}
                          </Badge>
                        </TableCell>
                        <TableCell align="right">
                          <div className="flex justify-end gap-1">
                            <ActionIcon
                              label={`Ver compra ${getShoppingCode(shopping)}`}
                              onClick={() => openDetail(shopping)}
                            >
                              <TbEye size={17} />
                            </ActionIcon>
                            <ActionIcon
                              label={`Editar compra ${getShoppingCode(shopping)}`}
                              onClick={() => openEdit(shopping)}
                            >
                              <TbPencil size={17} />
                            </ActionIcon>
                            <ActionIcon
                              label={
                                shopping.isClosed
                                  ? `Reabrir compra ${getShoppingCode(shopping)}`
                                  : `Cerrar compra ${getShoppingCode(shopping)}`
                              }
                              onClick={() => handleToggleClosed(shopping)}
                              disabled={!canToggle || toggleClosed.isPending}
                              title={
                                !canToggle
                                  ? 'Añade al menos un producto para cerrar la compra'
                                  : undefined
                              }
                            >
                              {shopping.isClosed ? (
                                <TbLockOpen size={17} />
                              ) : (
                                <TbLock size={17} />
                              )}
                            </ActionIcon>
                            <ActionIcon
                              label={`Eliminar compra ${getShoppingCode(shopping)}`}
                              onClick={() => requestDelete(shopping)}
                              danger
                            >
                              <TbTrash size={17} />
                            </ActionIcon>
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

        {!shoppingsQuery.isError ? (
          <Pagination
            page={meta.page ?? page}
            pageCount={meta.pageCount ?? 1}
            onChange={setPage}
            total={meta.total ?? 0}
            pageSize={meta.pageSize ?? PAGE_SIZE}
            itemLabel="compras"
          />
        ) : null}
      </Card>

      <ProductPurchaseFormModal
        open={formModal.isOpen}
        onClose={formModal.close}
        shopping={editing}
        configuration={configurationQuery.data}
      />

      <ShoppingDetailModal
        open={detailModal.isOpen}
        shopping={selected}
        configuration={configurationQuery.data}
        productMode
        onClose={detailModal.close}
        onEdit={() => selected && openEdit(selected)}
        onDelete={() => selected && requestDelete(selected)}
        onToggleClosed={() => selected && handleToggleClosed(selected)}
        toggling={toggleClosed.isPending}
      />

      <ConfirmDialog
        open={deleteDialog.isOpen}
        onClose={deleteDialog.close}
        onConfirm={confirmDelete}
        title="Eliminar compra"
        description={`Vas a eliminar la compra ${getShoppingCode(
          deleteTarget,
        )}. Los productos asociados no se borran, pero quedarán Sin compra. Esta acción no se puede deshacer.`}
        confirmLabel="Sí, eliminar"
        loading={deleteShopping.isPending}
      />
    </div>
  );
}
