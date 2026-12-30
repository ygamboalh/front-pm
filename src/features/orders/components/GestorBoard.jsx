import { useMemo, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbClock,
  TbCopy,
  TbPackage,
  TbPhone,
  TbPhoto,
  TbRefresh,
  TbShoppingBag,
  TbTag,
  TbUser,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import {
  formatCup,
  formatDateTime,
  formatNumber,
} from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  resolveStoreImage,
  storeProductPath,
  storeShareUrl,
} from '@/features/tienda-online/api';

function productLink(product) {
  if (product.publicCode) {
    const shareUrl = storeShareUrl(product.publicCode);
    if (shareUrl) return shareUrl;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${storeProductPath(product.documentId || product.id)}`;
  }
  return '';
}

function activeReservation(product) {
  const reservation = product.reservation;
  if (!reservation) return null;
  const untilTime = reservation.until ? new Date(reservation.until).getTime() : 0;
  if (reservation.active === false) return null;
  if (untilTime && untilTime <= Date.now()) return null;
  return reservation;
}

function summarizeProducts(products = []) {
  const list = Array.isArray(products) ? products : [];
  const active = list.filter(
    (product) =>
      product.status !== 'Vendido' &&
      product.sold === null &&
      !['Cancelada', 'No disponible'].includes(product.status),
  );
  const sold = list.filter(
    (product) => product.status === 'Vendido' || product.sold,
  );
  const reserved = active.filter((product) => Boolean(activeReservation(product)));
  const sum = (items, getter) =>
    items.reduce((total, item) => total + (Number(getter(item)) || 0), 0);

  return {
    active,
    sold,
    reserved,
    activeCount: active.length,
    reservedCount: reserved.length,
    soldCount: sold.length,
    totalProfit: sum(sold, (product) => product.sold?.profit ?? product.gestorProfit),
    totalSales: sum(sold, (product) => product.sold?.salePrice ?? product.sellPrice),
    businessReceived: sum(
      sold,
      (product) => product.sold?.businessAmount ?? product.gestorMinPrice,
    ),
    activeSaleValue: sum(active, (product) => product.sellPrice),
    activeMinValue: sum(active, (product) => product.gestorMinPrice),
  };
}

function StatTile({ icon: Icon, label, value, hint, tone = 'text-slate-900' }) {
  return (
    <div className="rounded-2xl bg-white/75 px-2.5 py-2 shadow-sm ring-1 ring-inset ring-white/60 backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        <Icon size={14} aria-hidden="true" className="text-slate-700" />
        <p className="text-[8px] font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </p>
      </div>
      <p className={cn('mt-1 text-base font-bold leading-none tabular-nums', tone)}>
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[9px] leading-tight text-slate-600">{hint}</p>
      ) : null}
    </div>
  );
}

function ProductCard({
  product,
  onReserve,
  onRelease,
  onRequestSale,
  onPreview,
  commissionPercent = 5,
  releasingId = null,
}) {
  const reservation = activeReservation(product);
  const link = productLink(product);
  const shareMessage = `Mira este producto en Primera Mano: ${
    product.description
  } — ${formatCup(product.sellPrice)}. ${link}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const isActive = product.status !== 'Vendido' && !product.sold;
  const estimatedCommission = Math.round(
    ((Number(product.sellPrice) || 0) * commissionPercent) / 100,
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  };

  return (
    <article className="overflow-hidden rounded-3xl border border-store-line bg-store-surface shadow-store-card">
      <div className="h-1.5 w-full bg-gradient-to-r from-lime-400 via-emerald-500 to-teal-500" />

      <div className="flex gap-3 p-3">
        <button
          type="button"
          onClick={() => onPreview?.(product)}
          className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-store-soft"
          aria-label={`Ver imagen de ${product.description || 'producto'}`}
        >
          {product.imageThumb || product.image ? (
            <img
              src={resolveStoreImage(product.imageThumb || product.image)}
              alt={product.description}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
              <TbPackage size={28} aria-hidden="true" />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
              {product.category || 'Producto'}
            </p>
            {reservation ? (
              <Badge
                variant="warning-light"
                className="!shrink-0 !px-1.5 !py-0 !text-[9px]"
              >
                Reservado
              </Badge>
            ) : (
              <Badge
                variant="success-light"
                className="!shrink-0 !px-1.5 !py-0 !text-[9px]"
              >
                Disponible
              </Badge>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-store-ink">
            {product.description}
          </p>
          {product.condition ? (
            <p className="mt-0.5 truncate text-[9px] text-store-ink-faint">
              {product.condition}
            </p>
          ) : null}

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <div className="rounded-xl bg-store-soft px-2 py-1.5">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-store-ink-faint">
                Precio de venta
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-store-price">
                {formatCup(product.sellPrice)}
              </p>
              <p className="text-[8px] text-store-ink-faint">No modificable</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-2 py-1.5 ring-1 ring-inset ring-emerald-200">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-emerald-700">
                Tu comisión ({commissionPercent}%)
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-store-gain">
                {formatCup(estimatedCommission)}
              </p>
              <p className="text-[8px] text-emerald-700/80">
                Estimada sobre la venta
              </p>
            </div>
          </div>
        </div>
      </div>

      {reservation ? (
        <div className="mx-3 rounded-2xl border border-amber-200 bg-amber-50 p-2.5">
          <div className="flex items-start gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <TbUser size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-amber-700">
                Reservado para cliente
              </p>
              <p className="truncate text-xs font-semibold text-amber-950">
                {reservation.clientName || 'Cliente'}
              </p>
              {reservation.clientPhone ? (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-amber-800">
                  <TbPhone size={11} aria-hidden="true" />
                  {reservation.clientPhone}
                </p>
              ) : null}
              {reservation.until ? (
                <p className="mt-1 inline-flex items-center gap-1 text-[9px] text-amber-700">
                  <TbClock size={11} aria-hidden="true" />
                  Hasta {formatDateTime(reservation.until)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {isActive && onRequestSale ? (
        <div className="mt-3 px-3">
          <button
            type="button"
            onClick={() => onRequestSale(product)}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-xs font-semibold text-white shadow-sm transition active:scale-[0.99]"
          >
            <TbShoppingBag size={17} aria-hidden="true" /> Solicitar venta
          </button>
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap gap-1.5 px-3 pb-3">
        {onPreview ? (
          <button
            type="button"
            onClick={() => onPreview(product)}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2.5 text-[10px] font-semibold text-store-ink-soft transition hover:bg-store-soft"
          >
            <TbPhoto size={15} aria-hidden="true" /> Ver imagen y compartir
          </button>
        ) : null}
        {isActive ? (
          <>
            <button
              type="button"
              onClick={() => onReserve?.(product)}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-2.5 text-[10px] font-semibold text-white transition active:scale-[0.99]"
            >
              <TbCalendarMonth size={15} aria-hidden="true" />
              {reservation ? 'Cambiar reserva' : 'Reservar cliente'}
            </button>
            {reservation ? (
              <button
                type="button"
                onClick={() => onRelease?.(product)}
                disabled={releasingId === product.id}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2.5 text-[10px] font-semibold text-store-ink-soft transition hover:bg-store-soft disabled:cursor-wait disabled:opacity-60"
              >
                {releasingId === product.id ? 'Liberando…' : 'Liberar'}
              </button>
            ) : null}
          </>
        ) : null}
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-2.5 text-[10px] font-semibold text-white transition hover:bg-[#1ebe5b]"
        >
          <TbBrandWhatsapp size={15} aria-hidden="true" /> Compartir
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2.5 text-[10px] font-semibold text-store-ink-soft transition hover:bg-store-soft"
        >
          <TbCopy size={14} aria-hidden="true" /> Enlace
        </button>
      </div>

      {isActive ? (
        <p className="mx-3 mb-3 rounded-xl bg-store-soft/70 px-2.5 py-1.5 text-[9px] leading-snug text-store-ink-muted">
          Envía la solicitud de venta desde la app. El administrador confirma el
          precio final y cierra la venta; tu comisión es del{' '}
          {commissionPercent}% sobre la venta, sin envío.
        </p>
      ) : null}
    </article>
  );
}

function SaleHistoryRow({ product }) {
  const sold = product.sold || {};
  const clientName = sold.clientName || 'Cliente';
  const clientPhone = sold.clientPhone || '';
  const profit = sold.profit ?? product.gestorProfit;

  return (
    <article className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-store-gain ring-1 ring-inset ring-emerald-200">
          <TbCheck size={21} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-1 text-xs font-semibold text-store-ink">
                {product.description}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-store-ink-muted">
                <TbUser size={12} aria-hidden="true" />
                <span className="truncate">{clientName}</span>
                {clientPhone ? ` · ${clientPhone}` : ''}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm font-bold tabular-nums text-store-gain">
                {formatCup(profit)}
              </p>
              <p className="text-[9px] text-store-ink-faint">Tu ganancia</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-store-line/70 pt-2 text-[9px] text-store-ink-muted">
            <span className="inline-flex items-center gap-1">
              <TbCalendarMonth size={11} aria-hidden="true" />
              {sold.date ? formatDateTime(sold.date) : 'Sin fecha'}
            </span>
            <span>
              Vendido {formatCup(sold.salePrice ?? product.sellPrice)} ·
              Entregado {formatCup(sold.businessAmount ?? product.gestorMinPrice)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton light className="h-44 w-full rounded-3xl" />
      <div className="flex gap-2">
        <Skeleton light className="h-9 w-28 rounded-full" />
        <Skeleton light className="h-9 w-28 rounded-full" />
        <Skeleton light className="h-9 w-24 rounded-full" />
      </div>
      {Array.from({ length: 2 }).map((_, index) => (
        <Skeleton key={index} light className="h-64 w-full rounded-3xl" />
      ))}
    </div>
  );
}

export default function GestorBoard({
  products = [],
  loading = false,
  error = null,
  onRetry,
  onRefresh,
  refreshing = false,
  onReserve,
  onRelease,
  onRequestSale,
  onPreview,
  commissionPercent = 5,
  releasingId = null,
  preview = false,
  gestorName = '',
}) {
  const [filter, setFilter] = useState('active');
  const summary = useMemo(() => summarizeProducts(products), [products]);
  const visibleActive = useMemo(
    () =>
      filter === 'reserved'
        ? summary.active.filter((product) => activeReservation(product))
        : summary.active,
    [filter, summary.active],
  );
  const visibleSold = useMemo(
    () =>
      [...summary.sold].sort((left, right) => {
        const l = new Date(left.sold?.date || 0).getTime() || 0;
        const r = new Date(right.sold?.date || 0).getTime() || 0;
        return r - l;
      }),
    [summary.sold],
  );

  if (loading) return <BoardSkeleton />;

  if (error) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-8 text-center">
        <TbPackage size={36} className="mx-auto text-rose-400" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-rose-800">
          No se pudieron cargar tus productos
        </p>
        <p className="mt-1 text-[11px] text-rose-700">
          Revisa tu conexión e inténtalo de nuevo.
        </p>
        {onRetry ? (
          <Button
            size="sm"
            variant="secondary-light"
            onClick={onRetry}
            loading={refreshing}
            className="mt-4"
          >
            <TbRefresh size={16} aria-hidden="true" /> Reintentar
          </Button>
        ) : null}
      </div>
    );
  }

  const filters = [
    {
      value: 'active',
      label: 'Productos',
      count: summary.activeCount,
      icon: TbShoppingBag,
    },
    {
      value: 'reserved',
      label: 'Reservados',
      count: summary.reservedCount,
      icon: TbClock,
    },
    {
      value: 'sold',
      label: 'Vendidos',
      count: summary.soldCount,
      icon: TbCheck,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-lime-300 via-emerald-300 to-teal-400 p-4 text-slate-900 shadow-store-card">
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/35 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-emerald-700/15 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            {gestorName ? (
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-900/80">
                {gestorName}
              </p>
            ) : null}
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-900/80">
              Ganancia acumulada
            </p>
            <p className="mt-1 text-3xl font-extrabold leading-none tabular-nums text-slate-900">
              {formatCup(summary.totalProfit)}
            </p>
            <p className="mt-2 text-[11px] font-medium text-emerald-950/80">
              {formatNumber(summary.soldCount)}{' '}
              {summary.soldCount === 1
                ? 'venta registrada'
                : 'ventas registradas'}
              {summary.activeCount > 0
                ? ` · ${formatNumber(summary.activeCount)} productos en tu poder`
                : ''}
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/75 text-emerald-800 shadow-sm ring-1 ring-inset ring-white/70">
            <TbCash size={26} aria-hidden="true" />
          </span>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            icon={TbShoppingBag}
            label="Productos activos"
            value={formatNumber(summary.activeCount)}
            hint={formatCup(summary.activeSaleValue)}
          />
          <StatTile
            icon={TbClock}
            label="Reservados"
            value={formatNumber(summary.reservedCount)}
            hint="Separados para clientes"
          />
          <StatTile
            icon={TbTag}
            label="Ventas totales"
            value={formatCup(summary.totalSales)}
            hint={`Entregado al negocio ${formatCup(summary.businessReceived)}`}
          />
          <StatTile
            icon={TbCash}
            label="A entregar por activos"
            value={formatCup(summary.activeMinValue)}
            hint="Si se venden todos"
          />
        </div>
      </section>

      {preview ? (
        <div className="flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2 text-[10px] leading-snug text-violet-800">
          <TbPackage size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Vista de ejemplo.</strong> Estos
            productos, reservas y ventas son datos de prueba para revisar el
            diseño.
          </span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div className="scrollbar-none -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 pb-1">
          {filters.map(({ value, label, count, icon: Icon }) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-[0.98]',
                  active
                    ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                    : 'border-store-line bg-store-surface text-store-ink-soft',
                )}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[9px] font-bold tabular-nums',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-store-soft text-store-ink-muted',
                  )}
                >
                  {formatNumber(count)}
                </span>
              </button>
            );
          })}
        </div>
        {!preview && onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Actualizar"
            title="Actualizar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-store-line bg-store-surface text-store-ink-soft transition hover:bg-store-soft disabled:cursor-wait disabled:opacity-50"
          >
            <TbRefresh
              size={17}
              className={refreshing ? 'animate-spin' : undefined}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      {filter === 'sold' ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-store-ink">
              Historial de ventas
            </h2>
            <span className="text-[10px] text-store-ink-faint">
              {formatNumber(visibleSold.length)} ventas
            </span>
          </div>
          {visibleSold.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/70 px-4 py-6 text-center text-[11px] text-store-ink-muted">
              Todavía no tienes ventas registradas por el administrador.
            </div>
          ) : (
            <div className="space-y-2">
              {visibleSold.map((product) => (
                <SaleHistoryRow
                  key={product.id || product.documentId}
                  product={product}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-2.5">
          {visibleActive.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-store-line bg-store-surface/70 px-4 py-10 text-center">
              <TbShoppingBag
                size={40}
                className="mx-auto text-store-ink-faint"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-semibold text-store-ink">
                {filter === 'reserved'
                  ? 'No tienes productos reservados'
                  : 'No tienes productos asignados'}
              </p>
              <p className="mt-1 text-[11px] text-store-ink-muted">
                Cuando el administrador te asigne productos aparecerán aquí.
              </p>
            </div>
          ) : (
            visibleActive.map((product) => (
              <ProductCard
                key={product.id || product.documentId}
                product={product}
                onReserve={onReserve}
                onRelease={onRelease}
                onRequestSale={onRequestSale}
                onPreview={onPreview}
                commissionPercent={commissionPercent}
                releasingId={releasingId}
              />
            ))
          )}
        </section>
      )}

      {filter === 'active' && visibleSold.length > 0 ? (
        <button
          type="button"
          onClick={() => setFilter('sold')}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-store-line bg-store-surface py-2.5 text-[11px] font-semibold text-emerald-700 shadow-store-card"
        >
          <TbCheck size={15} aria-hidden="true" /> Ver historial de ventas (
          {formatNumber(visibleSold.length)})
        </button>
      ) : null}
    </div>
  );
}
