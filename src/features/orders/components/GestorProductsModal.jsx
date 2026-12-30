import { useMemo, useState } from 'react';
import {
  TbCash,
  TbCheck,
  TbClock,
  TbPackage,
  TbShoppingCart,
  TbUser,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Badge from '@/shared/components/ui/Badge';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDateTime } from '@/shared/lib/formatters';
import {
  useAdminGestorProducts,
  useRegisterGestorSale,
} from '../hooks';
import GestorSaleModal from './GestorSaleModal';

function activeReservation(product) {
  const reservation = product.reservation;
  if (!reservation) return null;
  if (reservation.active === false) return null;
  if (reservation.until && new Date(reservation.until).getTime() <= Date.now()) {
    return null;
  }
  return reservation;
}

export default function GestorProductsModal({ gestor, onClose }) {
  const documentId = gestor?.documentId || gestor?.id || '';
  const productsQuery = useAdminGestorProducts(documentId, Boolean(gestor));
  const registerSale = useRegisterGestorSale();
  const [saleTarget, setSaleTarget] = useState(null);
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);

  const { activeProducts, soldProducts } = useMemo(() => {
    const active = [];
    const sold = [];
    for (const product of products) {
      if (product.status === 'Vendido' || product.sold) sold.push(product);
      else active.push(product);
    }
    return { activeProducts: active, soldProducts: sold };
  }, [products]);

  if (!gestor) return null;

  const handleSale = async (clientValues) => {
    if (!saleTarget) return;
    try {
      await registerSale.mutateAsync({
        documentId: saleTarget.documentId || saleTarget.id,
        ...clientValues,
      });
      toast.success('Venta registrada y dinero ingresado a Caja');
      setSaleTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo registrar la venta'));
    }
  };

  return (
    <>
      <Modal
        open={Boolean(gestor)}
        onClose={registerSale.isPending ? undefined : onClose}
        title={`Gestoría de ${gestor.name}`}
        description="Productos asignados, reservas y ventas registradas"
        size="lg"
        closeOnBackdrop={!registerSale.isPending}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        }
      >
        {productsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : productsQuery.isError ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            No se pudieron cargar los productos del gestor.
          </p>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-canvas/30 px-4 py-8 text-center">
            <TbPackage size={32} className="mx-auto text-ink-faint" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-ink">
              Este gestor todavía no tiene productos asignados
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              Asígnale productos desde la sección Tienda.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <section>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">
                  Productos activos
                </h3>
                <Badge variant="brand">{activeProducts.length}</Badge>
              </div>
              {activeProducts.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  No tiene productos activos.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {activeProducts.map((product) => {
                    const reservation = activeReservation(product);
                    const profit = Math.max(
                      0,
                      Number(product.sellPrice) - Number(product.gestorMinPrice),
                    );
                    return (
                      <article
                        key={product.documentId || product.id}
                        className="rounded-xl border border-line bg-canvas/30 p-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
                            {product.imageThumb || product.image ? (
                              <img
                                src={product.imageThumb || product.image}
                                alt={product.description}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-ink-faint">
                                <TbPackage size={20} aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="line-clamp-2 text-xs font-semibold text-ink">
                                  {product.description}
                                </p>
                                <p className="mt-0.5 text-[10px] text-ink-muted">
                                  {product.category || 'Sin categoría'}
                                  {product.condition ? ` · ${product.condition}` : ''}
                                </p>
                              </div>
                              {reservation ? (
                                <Badge variant="warning">Reservado</Badge>
                              ) : (
                                <Badge variant="success">Disponible</Badge>
                              )}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
                              <span className="text-ink-muted">
                                Precio:{' '}
                                <strong className="text-price">
                                  {formatCup(product.sellPrice)}
                                </strong>
                              </span>
                              <span className="text-ink-muted">
                                Negocio:{' '}
                                <strong className="text-ink">
                                  {formatCup(product.gestorMinPrice)}
                                </strong>
                              </span>
                              <span className="text-ink-muted">
                                Gestor:{' '}
                                <strong className="text-gain">
                                  {formatCup(profit)}
                                </strong>
                              </span>
                            </div>
                            {reservation ? (
                              <p className="mt-1.5 inline-flex flex-wrap items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[10px] text-amber-800 ring-1 ring-inset ring-amber-200">
                                <TbUser size={12} aria-hidden="true" />
                                {reservation.clientName || 'Cliente'}
                                {reservation.clientPhone
                                  ? ` · ${reservation.clientPhone}`
                                  : ''}
                                {reservation.until ? (
                                  <>
                                    <TbClock size={11} aria-hidden="true" /> hasta{' '}
                                    {formatDateTime(reservation.until)}
                                  </>
                                ) : null}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div className="mt-2 flex justify-end">
                          <Button
                            size="sm"
                            onClick={() => setSaleTarget(product)}
                            disabled={Number(product.sellPrice) <= 0}
                          >
                            <TbShoppingCart size={16} aria-hidden="true" />
                            Registrar venta
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">
                  Ventas registradas
                </h3>
                <Badge variant="success">{soldProducts.length}</Badge>
              </div>
              {soldProducts.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  Todavía no hay ventas registradas para este gestor.
                </p>
              ) : (
                <div className="mt-2 overflow-hidden rounded-xl border border-line">
                  {soldProducts.map((product) => {
                    const sold = product.sold || {};
                    return (
                      <div
                        key={product.documentId || product.id}
                        className="flex items-start gap-3 border-b border-line last:border-b-0 px-3 py-2.5"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gain/10 text-gain">
                          <TbCheck size={16} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="line-clamp-1 text-xs font-semibold text-ink">
                              {product.description}
                            </p>
                            <p className="shrink-0 text-xs font-semibold tabular-nums text-gain">
                              {formatCup(sold.profit ?? product.gestorProfit)}
                            </p>
                          </div>
                          <p className="mt-0.5 text-[10px] text-ink-muted">
                            {sold.clientName || 'Cliente'}
                            {sold.clientPhone ? ` · ${sold.clientPhone}` : ''} ·{' '}
                            {sold.date ? formatDateTime(sold.date) : 'Sin fecha'}
                          </p>
                          <p className="mt-0.5 text-[10px] text-ink-faint">
                            Vendido {formatCup(sold.salePrice ?? product.sellPrice)} ·
                            Negocio {formatCup(sold.businessAmount ?? product.gestorMinPrice)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </Modal>

      <GestorSaleModal
        open={Boolean(saleTarget)}
        product={saleTarget}
        loading={registerSale.isPending}
        onClose={() => {
          if (!registerSale.isPending) setSaleTarget(null);
        }}
        onSubmit={handleSale}
      />
    </>
  );
}
