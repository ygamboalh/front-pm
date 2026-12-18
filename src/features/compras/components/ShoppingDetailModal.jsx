import { useEffect, useMemo, useState } from 'react';
import {
  TbCheck,
  TbLock,
  TbLockOpen,
  TbPencil,
  TbPlus,
  TbShoppingCart,
  TbTrash,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Badge from '@/shared/components/ui/Badge';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/shared/components/ui/Table';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import {
  formatCup,
  formatDate,
  formatNumber,
  formatUsd,
} from '@/shared/lib/formatters';
import { deliveredStatusVariant, productStatusLabel } from '@/shared/lib/status';
import {
  PURCHASE_ORIGIN_LABELS,
  PURCHASE_TYPE_LABELS,
  SENT_BY_LABELS,
} from '@/shared/lib/constants';
import { cn } from '@/shared/lib/cn';
import ProductFormModal from '@/features/productos/components/ProductFormModal';
import { useUpdateProductPrice } from '@/features/productos/hooks';
import { getShoppingCode, normalizeShoppingType } from '../api';
import { summarizeShoppingProducts } from '../summary';
import { useShoppingEncargos, useShoppingProducts } from '../hooks';

const ENCARGO_COLUMNS = 5;
const PRODUCT_COLUMNS = 9;
const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

function Field({ label, value, tone, hint }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-semibold tabular-nums',
          tone || 'text-ink',
        )}
      >
        {value || '—'}
      </dd>
      {hint ? <p className="mt-0.5 text-[10px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

function priceInputClass() {
  return 'h-8 w-20 rounded-md border border-line bg-surface px-1.5 text-right text-xs font-medium tabular-nums text-ink outline-none transition focus:border-brand-500';
}

export default function ShoppingDetailModal({
  open,
  shopping,
  onClose,
  onEdit,
  onDelete,
  onToggleClosed,
  toggling = false,
  configuration = null,
}) {
  const encargosQuery = useShoppingEncargos(shopping?.documentId, open);
  const productsQuery = useShoppingProducts(shopping?.documentId, open);
  const updateProductPrice = useUpdateProductPrice();
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [priceEditId, setPriceEditId] = useState('');
  const [priceForm, setPriceForm] = useState({ sellPrice: '', outPrice: '' });

  useEffect(() => {
    if (!open) {
      setProductFormOpen(false);
      setPriceEditId('');
      setPriceForm({ sellPrice: '', outPrice: '' });
    }
  }, [open]);

  useEffect(() => {
    setPriceEditId('');
    setPriceForm({ sellPrice: '', outPrice: '' });
  }, [shopping?.documentId]);

  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );
  const summary = useMemo(
    () => summarizeShoppingProducts(products),
    [products],
  );

  if (!shopping) return null;

  const encargos = encargosQuery.data?.items ?? [];
  const isClosed = Boolean(shopping.isClosed);
  const shoppingType = normalizeShoppingType(shopping);
  const code = getShoppingCode(shopping);
  const encargosTotal = encargosQuery.data?.total ?? 0;
  const productsTotal = products.length;
  const closeDisabled =
    !isClosed &&
    (encargosQuery.isLoading ||
      productsQuery.isLoading ||
      (encargosTotal === 0 && productsTotal === 0));

  const startPriceEdit = (product) => {
    setPriceEditId(product.documentId || String(product.id));
    setPriceForm({
      sellPrice: String(product.sellPrice ?? 0),
      outPrice: String(product.outPrice ?? product.sellPrice ?? 0),
    });
  };

  const cancelPriceEdit = () => {
    setPriceEditId('');
    setPriceForm({ sellPrice: '', outPrice: '' });
  };

  const savePriceEdit = async (product) => {
    const sellPrice = Math.round(Number(priceForm.sellPrice) || 0);
    const outPrice = Math.round(Number(priceForm.outPrice) || 0);

    if (sellPrice <= 0) {
      toast.error('Indica un precio de venta mayor que 0');
      return;
    }

    try {
      await updateProductPrice.mutateAsync({
        documentId: product.documentId,
        current: product,
        sellPrice,
        outPrice,
      });
      toast.success('Precio actualizado');
      cancelPriceEdit();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo actualizar el precio'),
      );
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`Compra ${code}`}
        description={`Registrada el ${formatDate(shopping.shoppingCreatedAt)}`}
        size="xl"
        footer={
          <>
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={onDelete}
            >
              <TbTrash size={24} /> Eliminar
            </Button>
            <Button variant="secondary" onClick={onEdit}>
              <TbPencil size={24} /> Editar
            </Button>
            <Button
              variant={isClosed ? 'secondary' : 'primary'}
              onClick={onToggleClosed}
              loading={toggling}
              disabled={closeDisabled}
              title={
                closeDisabled
                  ? 'Añade al menos un encargo o producto para cerrar la compra'
                  : undefined
              }
            >
              {isClosed ? <TbLockOpen size={24} /> : <TbLock size={24} />}
              {isClosed ? 'Reabrir compra' : 'Cerrar compra'}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isClosed ? 'neutral' : 'brand'}>
              {isClosed ? 'Cerrada' : 'Abierta'}
            </Badge>
            <Badge variant={shoppingType === 'local' ? 'percent' : 'neutral'}>
              {PURCHASE_TYPE_LABELS[shoppingType]}
            </Badge>
            {shoppingType === 'internet' ? (
              <>
                <Badge variant="neutral">
                  {SENT_BY_LABELS[shopping.sentBy] || shopping.sentBy || 'Sin envío'}
                </Badge>
                <Badge variant="neutral">Zelle {formatCup(shopping.usdPrice)}</Badge>
              </>
            ) : null}
          </div>

          <div>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-semibold text-ink">
                Resultado de productos
              </h3>
              <Button
                size="sm"
                onClick={() => setProductFormOpen(true)}
              >
                <TbPlus size={20} /> Nuevo producto
              </Button>
            </div>

            {productsQuery.isLoading ? (
              <div className="space-y-2 pt-3">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ) : productsQuery.isError ? (
              <p className="pt-3 text-xs text-danger">
                No se pudieron cargar los productos de esta compra.
              </p>
            ) : productsTotal === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-line bg-canvas/30 px-4 py-6 text-center">
                <TbShoppingCart
                  size={30}
                  className="mx-auto text-ink-faint"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-medium text-ink">
                  Esta compra todavía no tiene productos
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Registra los productos comprados en este lote para seguir su
                  recuperación y resultado.
                </p>
              </div>
            ) : (
              <>
                <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas/40 p-4 sm:grid-cols-3">
                  <Field
                    label="Costo total"
                    value={formatCup(summary.totalCost)}
                    tone="text-price"
                    hint={`${formatNumber(summary.count)} productos`}
                  />
                  <Field
                    label="Recuperado"
                    value={formatCup(summary.recovered)}
                    tone="text-gain"
                    hint={`${formatNumber(summary.soldCount)} vendidos`}
                  />
                  <Field
                    label="Falta por recuperar"
                    value={formatCup(summary.missingToRecover)}
                    tone="text-price"
                  />
                  <Field
                    label="% recuperado"
                    value={
                      summary.totalCost > 0
                        ? `${percentFormatter.format(summary.recoveredPercent)} %`
                        : '—'
                    }
                    tone="text-percent"
                  />
                  <Field
                    label="Ganancia realizada"
                    value={formatCup(summary.realizedGain)}
                    tone={
                      summary.realizedGain >= 0 ? 'text-gain' : 'text-danger'
                    }
                  />
                  <Field
                    label="Margen real"
                    value={
                      summary.recovered > 0
                        ? `${percentFormatter.format(summary.realizedMarginPercent)} %`
                        : '—'
                    }
                    tone="text-percent"
                  />
                  <Field
                    label="Resultado actual"
                    value={formatCup(summary.currentResult)}
                    tone={
                      summary.currentResult >= 0 ? 'text-gain' : 'text-danger'
                    }
                    hint="Recuperado − costo total"
                  />
                  <Field
                    label="Inventario restante"
                    value={formatCup(summary.remainingCost)}
                    hint={`${formatNumber(summary.pendingCount)} por vender · valor ${formatCup(summary.remainingValue)}`}
                  />
                  <Field
                    label="Proyección al vender todo"
                    value={formatCup(summary.projectedGain)}
                    tone={
                      summary.projectedGain >= 0 ? 'text-gain' : 'text-danger'
                    }
                    hint={
                      summary.projectedRevenue > 0
                        ? `Ventas ${formatCup(summary.projectedRevenue)} · margen ${percentFormatter.format(summary.projectedMarginPercent)} %`
                        : undefined
                    }
                  />
                </dl>

                <div className="mt-4">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>Producto</TableHeaderCell>
                        <TableHeaderCell>Estado</TableHeaderCell>
                        <TableHeaderCell align="right">Costo</TableHeaderCell>
                        <TableHeaderCell align="right">Precio app</TableHeaderCell>
                        <TableHeaderCell align="right">Precio local</TableHeaderCell>
                        <TableHeaderCell align="right">Vendido</TableHeaderCell>
                        <TableHeaderCell align="right">Ganancia</TableHeaderCell>
                        <TableHeaderCell>Fecha venta</TableHeaderCell>
                        <TableHeaderCell align="right">Acciones</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {products.map((product) => {
                        const productKey =
                          product.documentId || String(product.id);
                        const editing = priceEditId === productKey;
                        const isSold = product.deliveredStatus === 'Vendido';
                        const thumbnail = resolveMediaThumbnail(
                          product.productImage,
                          'thumbnail',
                        );
                        const rowGain = isSold
                          ? Number(product.gainReal) ||
                            (Number(product.soldPrice) || 0) -
                              (Number(product.totalCost) || 0)
                          : Number(product.gainPlanned) ||
                            (Number(product.sellPrice) || 0) -
                              (Number(product.totalCost) || 0);

                        return (
                          <TableRow key={productKey}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {thumbnail ? (
                                  <img
                                    src={thumbnail}
                                    alt={product.productDescription || 'Producto'}
                                    className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-line"
                                  />
                                ) : (
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-raised text-ink-faint">
                                    <TbShoppingCart size={18} aria-hidden="true" />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="line-clamp-2 max-w-[200px] text-xs font-medium text-ink">
                                    {product.productDescription || 'Producto'}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-ink-muted">
                                    {product.category || 'Sin categoría'} ·{' '}
                                    {PURCHASE_ORIGIN_LABELS[
                                      product.purchaseOrigin
                                    ] || 'Internet'}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={deliveredStatusVariant(
                                  product.deliveredStatus,
                                )}
                              >
                                {productStatusLabel(product.deliveredStatus)}
                              </Badge>
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {formatCup(product.totalCost)}
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {editing ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  aria-label={`Precio app de ${product.productDescription || 'producto'}`}
                                  value={priceForm.sellPrice}
                                  onChange={(event) =>
                                    setPriceForm((current) => ({
                                      ...current,
                                      sellPrice: event.target.value,
                                    }))
                                  }
                                  className={priceInputClass()}
                                />
                              ) : (
                                formatCup(product.sellPrice)
                              )}
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {editing ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  aria-label={`Precio local de ${product.productDescription || 'producto'}`}
                                  value={priceForm.outPrice}
                                  onChange={(event) =>
                                    setPriceForm((current) => ({
                                      ...current,
                                      outPrice: event.target.value,
                                    }))
                                  }
                                  className={priceInputClass()}
                                />
                              ) : (
                                formatCup(product.outPrice)
                              )}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'tabular-nums',
                                isSold
                                  ? 'font-semibold text-price'
                                  : 'text-ink-faint',
                              )}
                            >
                              {isSold ? formatCup(product.soldPrice) : '—'}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'tabular-nums',
                                isSold
                                  ? rowGain >= 0
                                    ? 'font-semibold text-gain'
                                    : 'font-semibold text-danger'
                                  : 'text-ink-muted',
                              )}
                              title={
                                isSold
                                  ? 'Ganancia real'
                                  : 'Ganancia planificada con el precio actual'
                              }
                            >
                              {formatCup(rowGain)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-ink-muted">
                              {isSold ? formatDate(product.soldDate) : '—'}
                            </TableCell>
                            <TableCell align="right">
                              {editing ? (
                                <div className="flex justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => savePriceEdit(product)}
                                    disabled={updateProductPrice.isPending}
                                    aria-label="Guardar precio"
                                    title="Guardar precio"
                                    className="rounded-md p-1.5 text-gain transition hover:bg-gain/10 disabled:opacity-50"
                                  >
                                    <TbCheck size={17} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={cancelPriceEdit}
                                    disabled={updateProductPrice.isPending}
                                    aria-label="Cancelar edición de precio"
                                    title="Cancelar"
                                    className="rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft disabled:opacity-50"
                                  >
                                    <TbX size={17} />
                                  </button>
                                </div>
                              ) : isSold ? null : (
                                <button
                                  type="button"
                                  onClick={() => startPriceEdit(product)}
                                  aria-label={`Ajustar precio de ${product.productDescription || 'producto'}`}
                                  title="Ajustar precio"
                                  className="rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft"
                                >
                                  <TbPencil size={17} />
                                </button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-semibold text-ink">Encargos</h3>
              <span className="text-xs text-ink-muted">
                {formatNumber(encargosQuery.data?.total ?? 0)} en total
              </span>
            </div>

            {encargosTotal > 0 ? (
              <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas/40 p-4 sm:grid-cols-3">
                <Field
                  label="Peso total"
                  value={`${formatNumber(shopping.totalWeight)} lb`}
                />
                <Field label="Encargos" value={formatNumber(shopping.totalEncargos)} />
                {shoppingType === 'internet' ? (
                  <>
                    <Field
                      label="Gasto en compra"
                      value={formatCup(shopping.buySpent)}
                      tone="text-price"
                    />
                    <Field
                      label="Gasto en envío"
                      value={formatCup(shopping.shippingSpent)}
                      tone="text-price"
                    />
                    <Field
                      label="Precio de la libra"
                      value={formatUsd(shopping.poundPrice)}
                      tone="text-price"
                    />
                  </>
                ) : null}
                <Field
                  label="Total gastado"
                  value={formatCup(shopping.totalSpent)}
                  tone="text-price"
                />
                {shoppingType === 'internet' ? (
                  <Field
                    label="Total gastado (USD)"
                    value={formatUsd(shopping.totalSpentUSD)}
                    tone="text-price"
                  />
                ) : null}
                <Field label="Ganancia" value={formatCup(shopping.gain)} tone="text-gain" />
                <Field label="Dinero entregado" value={formatCup(shopping.givenMoney)} />
              </dl>
            ) : null}

            {encargosQuery.isLoading ? (
              <div className="space-y-2 pt-3">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ) : encargosQuery.isError ? (
              <p className="pt-3 text-xs text-danger">
                No se pudieron cargar los encargos de esta compra.
              </p>
            ) : (
              <div className="mt-3">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Cliente</TableHeaderCell>
                      <TableHeaderCell>Producto</TableHeaderCell>
                      <TableHeaderCell>Estado</TableHeaderCell>
                      <TableHeaderCell align="right">Precio</TableHeaderCell>
                      <TableHeaderCell>Fecha</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {encargos.length === 0 ? (
                      <TableEmpty
                        colSpan={ENCARGO_COLUMNS}
                        icon={TbShoppingCart}
                        title="Sin encargos"
                        description={`No hay encargos registrados con shoppingId ${shopping.id}.`}
                      />
                    ) : (
                      encargos.map((encargo) => (
                        <TableRow key={encargo.documentId || encargo.id}>
                          <TableCell className="font-medium text-ink">
                            {encargo.ownerName || '—'}
                          </TableCell>
                          <TableCell className="max-w-[160px] truncate">
                            {encargo.productDescription || '—'}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={deliveredStatusVariant(
                                encargo.deliveredStatus,
                              )}
                            >
                              {encargo.deliveredStatus || '—'}
                            </Badge>
                          </TableCell>
                          <TableCell align="right">
                            {formatCup(encargo.productPrice)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-ink-muted">
                            {formatDate(encargo.encargoCreatedAt)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {encargosQuery.isFetching && !encargosQuery.isLoading ? (
              <div className="pt-2">
                <Skeleton className="h-2 w-24" />
              </div>
            ) : null}
          </div>
        </div>
      </Modal>

      <ProductFormModal
        open={productFormOpen}
        onClose={() => setProductFormOpen(false)}
        product={null}
        configuration={configuration}
        initialShoppingId={shopping.documentId}
        initialPurchaseType={shoppingType}
      />
    </>
  );
}
