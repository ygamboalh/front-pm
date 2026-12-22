import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  TbArrowDownRight,
  TbArrowRight,
  TbArrowUpRight,
  TbCash,
  TbChartLine,
  TbCircleCheck,
  TbPackage,
  TbReportAnalytics,
  TbShoppingCart,
  TbTruckDelivery,
  TbWallet,
} from 'react-icons/tb';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import EmptyState from '@/shared/components/ui/EmptyState';
import ErrorState from '@/shared/components/ui/ErrorState';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { Skeleton } from '@/shared/components/ui/Skeleton';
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
import { queryKeys } from '@/shared/api/queryKeys';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useCashMovements } from '@/features/caja/hooks';
import { summarizeCash } from '@/features/caja/api';
import { usePurchaseProducts } from '@/features/productos/hooks';
import { useMonthlyReports } from '@/features/informes/hooks';
import {
  formatPurchaseStatusBreakdown,
  summarizePurchasesByMonth,
} from '@/shared/lib/purchases';
import { formatDate, formatCup, formatNumber } from '@/shared/lib/formatters';
import { payStatusVariant } from '@/shared/lib/status';
import { cn } from '@/shared/lib/cn';
import { fetchDashboardOverview, fetchSoldHistory } from '../api';
import {
  buildDailySeries,
  monthStats,
  percentChange,
  recentSales,
  topCategories,
} from '../metrics';
import SalesChart from '../components/SalesChart';

const PERIODS = [
  { value: 7, label: '7D' },
  { value: 30, label: '1M' },
  { value: 90, label: '3M' },
];

const PENDING_COLUMNS = 4;
const SALES_GOAL = 4000000;
const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

function TrendPill({ value }) {
  if (value === null || value === undefined) {
    return <span className="text-[10px] text-ink-faint">Sin comparación</span>;
  }

  const positive = value >= 0;
  const Icon = positive ? TbArrowUpRight : TbArrowDownRight;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
        positive ? 'bg-gain/10 text-gain' : 'bg-danger/10 text-danger',
      )}
    >
      <Icon size={18} aria-hidden="true" />
      {Math.abs(value).toFixed(1).replace('.', ',')}%
      <span className="font-normal text-ink-faint">vs mes ant.</span>
    </span>
  );
}

function SalesGoalCard({ amount, count, monthLabel, trend, goal = SALES_GOAL }) {
  const percent = goal > 0 ? ((Number(amount) || 0) / goal) * 100 : 0;
  const safePercent = Math.min(100, Math.max(0, percent));

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            Ventas del mes
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Avance del plan de ventas
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-300 ring-1 ring-inset ring-brand-500/20">
          <TbCash size={27} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums text-ink">
        {formatCup(amount)}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          {formatNumber(count)} ventas en {monthLabel}
        </p>
        {trend !== undefined ? <TrendPill value={trend} /> : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-ink-muted">Meta {formatCup(goal)}</span>
        <span className="font-semibold tabular-nums text-ink">
          {percentFormatter.format(percent)}%
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-hover">
        <div
          className="h-full rounded-full bg-brand-500"
          style={{ width: `${safePercent}%` }}
        />
      </div>
    </Card>
  );
}

function MonthComparisonCard({ purchases, sales, monthLabel }) {
  const maxValue = Math.max(Number(purchases.total) || 0, Number(sales.total) || 0, 1);
  const recoveredPercent =
    purchases.total > 0 ? (sales.total / purchases.total) * 100 : null;
  const net = sales.total - purchases.total;

  const rows = [
    {
      key: 'purchases',
      label: 'Gastado en compras',
      value: purchases.total,
      hint:
        purchases.count > 0
          ? `${formatNumber(purchases.count)} ${purchases.count === 1 ? 'producto' : 'productos'}: ${formatPurchaseStatusBreakdown(purchases.statuses)}`
          : 'Total de productos comprados en el mes',
      valueClass: 'text-danger',
      barClass: 'bg-danger',
    },
    {
      key: 'sales',
      label: 'Dinero recogido',
      value: sales.total,
      hint: `Total de ventas del mes · ${formatNumber(sales.count)} ${sales.count === 1 ? 'venta' : 'ventas'}`,
      valueClass: 'text-gain',
      barClass: 'bg-gain',
    },
  ];

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            Comparativa del mes
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">
            Compras vs. dinero recogido
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Gasto en compras de productos frente al total de ventas de {monthLabel}.
          </p>
        </div>
        {recoveredPercent !== null ? (
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold',
              net >= 0 ? 'bg-gain/10 text-gain' : 'bg-danger/10 text-danger',
            )}
          >
            {percentFormatter.format(recoveredPercent)}% recuperado
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.key}
            className="rounded-xl border border-line/70 bg-canvas/40 p-4"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">
              {row.label}
            </p>
            <p
              className={cn(
                'mt-1 text-2xl font-semibold leading-none tabular-nums',
                row.valueClass,
              )}
            >
              {formatCup(row.value)}
            </p>
            <p className="mt-1.5 text-xs text-ink-muted">{row.hint}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-hover">
              <div
                className={cn('h-full rounded-full', row.barClass)}
                style={{
                  width: `${Math.max(0, Math.min(100, (row.value / maxValue) * 100))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/70 px-4 py-3 text-xs">
        <span className="text-ink-muted">
          {purchases.total > 0 ? (
            <>
              Recuperado de las compras:{' '}
              <strong
                className={cn(
                  'font-semibold tabular-nums',
                  net >= 0 ? 'text-gain' : 'text-danger',
                )}
              >
                {percentFormatter.format(recoveredPercent)}%
              </strong>
            </>
          ) : (
            'Sin compras registradas este mes.'
          )}
        </span>
        <span className="text-ink-muted">
          Diferencia (ventas − compras):{' '}
          <strong
            className={cn(
              'font-semibold tabular-nums',
              net >= 0 ? 'text-gain' : 'text-danger',
            )}
          >
            {formatCup(net)}
          </strong>
        </span>
      </div>
    </Card>
  );
}

function FundCard({ total, storeCost, purchasedCost, cash, shipping }) {
  const rows = [
    { label: 'En tienda', value: formatCup(storeCost), tone: 'text-percent' },
    { label: 'Comprados', value: formatCup(purchasedCost), tone: 'text-price' },
    { label: 'Caja', value: formatCup(cash), tone: 'text-gain' },
    { label: 'Envíos', value: `-${formatCup(shipping)}`, tone: 'text-danger' },
  ];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            Fondo total
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Inventario + caja − envíos
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-300 ring-1 ring-inset ring-brand-500/20">
          <TbWallet size={27} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-3 text-[28px] font-semibold leading-none tabular-nums text-ink">
        {formatCup(total)}
      </p>

      <dl className="mt-4 space-y-1.5 border-t border-line/70 pt-3">
        {rows.map(({ label, value, tone }) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <dt className="text-[11px] text-ink-muted">{label}</dt>
            <dd className={cn('text-[11px] font-semibold tabular-nums', tone)}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function InventoryKpiCard({
  label,
  count,
  amount,
  percent,
  hint,
  icon: Icon,
  tone = 'percent',
  barClass = 'bg-percent',
}) {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-300 ring-brand-500/20',
    gain: 'bg-gain/10 text-gain ring-gain/20',
    price: 'bg-price/10 text-price ring-price/20',
    percent: 'bg-percent/10 text-percent ring-percent/20',
  };
  const safePercent = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            {label}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Artículos y valor al costo</p>
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
            tones[tone] || tones.percent,
          )}
        >
          <Icon size={27} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-[26px] font-semibold leading-none tabular-nums text-ink">
          {formatNumber(count)}
        </p>
        <p className="text-xs text-ink-muted">artículos</p>
      </div>

      <p className={cn('mt-2 text-lg font-semibold tabular-nums', tones[tone]?.split(' ')[1] || 'text-ink')}>
        {formatCup(amount)}
      </p>

      <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-ink-muted">del fondo total</span>
        <span className="font-semibold tabular-nums text-ink">
          {percentFormatter.format(safePercent)}%
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-hover">
        <div
          className={cn('h-full rounded-full', barClass)}
          style={{ width: `${safePercent}%` }}
        />
      </div>

      <p className="mt-3 text-xs text-ink-muted">{hint}</p>
    </Card>
  );
}

function CashCard({ cash, loading }) {
  const navigate = useNavigate();

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            Resumen de caja
          </p>
          <p className="mt-1 text-sm text-ink-muted">Saldo disponible</p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/10 text-brand-300 ring-1 ring-inset ring-brand-500/20">
          <TbWallet size={27} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-3 text-[30px] font-semibold leading-none tabular-nums text-ink">
        {loading ? '—' : formatCup(cash.balance)}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-gain/10 px-3 py-2 ring-1 ring-inset ring-gain/20">
          <p className="text-[10px] font-medium uppercase tracking-wide text-gain/80">
            Ingresos
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-gain">
            {loading ? '—' : formatCup(cash.income)}
          </p>
        </div>
        <div className="rounded-xl bg-danger/10 px-3 py-2 ring-1 ring-inset ring-danger/20">
          <p className="text-[10px] font-medium uppercase tracking-wide text-danger/80">
            Gastos
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-danger">
            {loading ? '—' : formatCup(cash.expenses)}
          </p>
        </div>
      </div>

      <Button variant="secondary" className="mt-4 w-full" onClick={() => navigate('/caja')}>
        Ir a caja <TbArrowRight size={23} aria-hidden="true" />
      </Button>
    </Card>
  );
}

const QUICK_ACTIONS = [
  {
    to: '/tienda',
    label: 'Vender producto',
    description: 'Consulta el stock y registra una venta',
    icon: TbCash,
  },
  {
    to: '/encargos',
    label: 'Nuevo encargo',
    description: 'Registra un pedido de cliente',
    icon: TbPackage,
  },
  {
    to: '/caja',
    label: 'Movimiento de caja',
    description: 'Añade un ingreso o gasto',
    icon: TbWallet,
  },
  {
    to: '/compras',
    label: 'Gestionar compras',
    description: 'Abre o cierra una compra',
    icon: TbShoppingCart,
  },
];

function QuickActionsCard() {
  return (
    <Card className="p-4">
      <p className="text-[15px] font-semibold text-ink">Acciones rápidas</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {QUICK_ACTIONS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col gap-2 rounded-xl border border-line/60 bg-canvas/40 p-3 transition hover:border-brand-500/30 hover:bg-surface-hover"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 text-brand-300">
              <Icon size={26} aria-hidden="true" />
            </span>
            <span className="text-[12px] font-medium leading-snug text-ink">{label}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

function RecentSalesCard({ sales }) {
  return (
    <Card>
      <CardHeader
        title="Últimas ventas"
        description="Movimientos de venta más recientes"
        actions={
          <Link
            to="/vendidos"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-300 hover:text-brand-200"
          >
            Ver todas <TbArrowRight size={20} aria-hidden="true" />
          </Link>
        }
      />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell align="right">Precio</TableHeaderCell>
            <TableHeaderCell align="right">Ganancia</TableHeaderCell>
            <TableHeaderCell align="right">Fecha</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sales.length === 0 ? (
            <TableEmpty
              colSpan={4}
              icon={TbCircleCheck}
              title="Todavía no hay ventas"
              description="Las ventas que registres aparecerán aquí."
            />
          ) : (
            sales.map((product) => {
              const thumb = resolveMediaThumbnail(product.productImage, 'thumbnail');
              return (
                <TableRow key={product.documentId || product.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-line"
                        />
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-ink-faint">
                          <CategoryIcon category={product.category} size={21} />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block max-w-[220px] truncate text-[13px] font-medium text-ink">
                          {product.productDescription || 'Producto'}
                        </span>
                        <span className="block truncate text-[11px] text-ink-muted">
                          {product.category || 'Otros'}
                        </span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell align="right" className="whitespace-nowrap tabular-nums text-price">
                    {formatCup(product.soldPrice)}
                  </TableCell>
                  <TableCell
                    align="right"
                    className={cn(
                      'whitespace-nowrap font-medium tabular-nums',
                      Number(product.gainReal) >= 0 ? 'text-gain' : 'text-danger',
                    )}
                  >
                    {formatCup(product.gainReal)}
                  </TableCell>
                  <TableCell align="right" className="whitespace-nowrap text-ink-muted">
                    {formatDate(product.soldDate)}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </Card>
  );
}

function TopCategoriesCard({ categories }) {
  const maxGain = categories[0]?.gain ?? 0;

  return (
    <Card>
      <CardHeader
        title="Top categorías"
        description="Ganancia del mes en curso"
        actions={<TbChartLine size={26} className="text-ink-faint" aria-hidden="true" />}
      />
      {categories.length === 0 ? (
        <p className="px-5 py-8 text-center text-xs text-ink-muted">
          Aún no hay ventas este mes para agrupar por categoría.
        </p>
      ) : (
        <ul className="divide-y divide-line/60">
          {categories.map((row) => (
            <li key={row.category} className="px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-ink-soft ring-1 ring-line">
                  <CategoryIcon category={row.category} size={23} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{row.category}</p>
                  <p className="text-[11px] text-ink-muted">
                    {formatNumber(row.count)} {row.count === 1 ? 'venta' : 'ventas'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-semibold tabular-nums text-gain">
                    {formatCup(row.gain)}
                  </p>
                  <p className="text-[10px] tabular-nums text-ink-faint">
                    {row.percent.toFixed(1).replace('.', ',')}%
                  </p>
                </div>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-hover">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: `${maxGain > 0 ? Math.max((row.gain / maxGain) * 100, 4) : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function OpenShoppingCard({ shopping }) {
  if (!shopping) {
    return (
      <Card>
        <CardHeader title="Compra abierta" description="Compra actualmente en curso" />
        <EmptyState
          icon={TbShoppingCart}
          title="No hay compra abierta"
          description="Abre una compra para empezar a registrar encargos y gastos."
          action={
            <Link
              to="/compras"
              className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-3 text-sm font-medium text-white transition hover:bg-brand-500"
            >
              Ir a compras
            </Link>
          }
        />
      </Card>
    );
  }

  const rows = [
    { label: 'Peso total', value: `${formatNumber(shopping.totalWeight)} lb` },
    { label: 'Gasto en compra', value: formatCup(shopping.buySpent), tone: 'text-price' },
    { label: 'Gasto en envío', value: formatCup(shopping.shippingSpent), tone: 'text-price' },
    { label: 'Encargos', value: formatNumber(shopping.totalEncargos ?? 0) },
  ];

  return (
    <Card>
      <CardHeader
        title="Compra abierta"
        description="Compra actualmente en curso"
        actions={
          <Badge variant="brand">
            <TbCircleCheck size={20} aria-hidden="true" /> Abierta
          </Badge>
        }
      />
      <dl className="divide-y divide-line/60">
        {rows.map(({ label, value, tone }) => (
          <div key={label} className="flex items-center justify-between gap-3 px-5 py-2.5">
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className={cn('text-[13px] font-semibold tabular-nums text-ink-soft', tone)}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="border-t border-line/70 px-5 py-3">
        <Link
          to="/compras"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-300 hover:text-brand-200"
        >
          Ver compra <TbArrowRight size={20} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

function PendingEncargosCard({ encargos }) {
  return (
    <Card>
      <CardHeader
        title="Encargos pendientes"
        description="Últimos pedidos sin entregar"
        actions={
          <Link
            to="/encargos"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-300 hover:text-brand-200"
          >
            Ver todos <TbArrowRight size={20} aria-hidden="true" />
          </Link>
        }
      />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Cliente</TableHeaderCell>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell>Pago</TableHeaderCell>
            <TableHeaderCell align="right">Fecha</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {encargos.length === 0 ? (
            <TableEmpty
              colSpan={PENDING_COLUMNS}
              icon={TbCircleCheck}
              title="Todo al día"
              description="No hay encargos pendientes de entrega."
            />
          ) : (
            encargos.map((encargo) => (
              <TableRow key={encargo.documentId || encargo.id}>
                <TableCell className="font-medium text-ink">
                  {encargo.ownerName || '—'}
                </TableCell>
                <TableCell className="max-w-[260px] truncate">
                  {encargo.productDescription || '—'}
                </TableCell>
                <TableCell>
                  <Badge variant={payStatusVariant(encargo.payStatus)}>
                    {encargo.payStatus || 'Sin estado'}
                  </Badge>
                </TableCell>
                <TableCell align="right" className="whitespace-nowrap text-ink-muted">
                  {formatDate(encargo.encargoCreatedAt)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={`kpi-${index}`} className="space-y-3 p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-3 w-32" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="space-y-4 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-64 w-full" />
        </Card>
        <div className="space-y-4">
          <Card className="space-y-3 p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-16 w-full" />
          </Card>
          <Card className="space-y-3 p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader title="Últimas ventas" description="Cargando…" />
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell align="right">Precio</TableHeaderCell>
                <TableHeaderCell align="right">Ganancia</TableHeaderCell>
                <TableHeaderCell align="right">Fecha</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableSkeleton rows={4} columns={4} />
          </Table>
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [period, setPeriod] = useState(30);

  const overviewQuery = useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: fetchDashboardOverview,
    retry: 1,
    staleTime: 60 * 1000,
  });
  const soldQuery = useQuery({
    queryKey: queryKeys.dashboard.soldHistory,
    queryFn: fetchSoldHistory,
    staleTime: 60 * 1000,
  });
  const cashQuery = useCashMovements();
  const purchaseProductsQuery = usePurchaseProducts();
  const monthlyReportsQuery = useMonthlyReports();

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(
    now.getMonth() + 1,
  ).padStart(2, '0')}`;
  const currentMonthlyReport = (monthlyReportsQuery.data ?? []).find(
    (report) => report.monthKey === currentMonthKey,
  );
  const salesGoal =
    Number(currentMonthlyReport?.salesGoal) > 0
      ? Number(currentMonthlyReport.salesGoal)
      : SALES_GOAL;

  const sold = useMemo(() => soldQuery.data ?? [], [soldQuery.data]);
  const purchases = useMemo(() => {
    const now = new Date();
    return summarizePurchasesByMonth(
      purchaseProductsQuery.data ?? [],
      now.getFullYear(),
      now.getMonth(),
    );
  }, [purchaseProductsQuery.data]);
  const series = useMemo(() => buildDailySeries(sold, period), [sold, period]);
  const periodTotals = useMemo(
    () =>
      series.reduce(
        (totals, item) => ({
          amount: totals.amount + item.amount,
          gain: totals.gain + item.gain,
          count: totals.count + item.count,
        }),
        { amount: 0, gain: 0, count: 0 },
      ),
    [series],
  );
  const month = useMemo(() => monthStats(sold, 0), [sold]);
  const previousMonth = useMemo(() => monthStats(sold, -1), [sold]);
  const categories = useMemo(() => topCategories(sold, 0, 5), [sold]);
  const recent = useMemo(() => recentSales(sold, 5), [sold]);
  const cash = useMemo(() => summarizeCash(cashQuery.data ?? []), [cashQuery.data]);

  const salesTrend = percentChange(month.amount, previousMonth.amount);
  const displayName = user?.username || user?.email?.split('@')[0] || 'equipo';
  const monthLabel = new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date());

  const data = overviewQuery.data;
  const configuration = data?.configuration ?? null;
  const counts = data?.counts ?? {
    total: 0,
    pending: 0,
    delivered: 0,
    stock: 0,
    purchased: 0,
    shipped: 0,
  };

  const metrics = data?.metrics ?? {
    storeCost: 0,
    purchasedCost: 0,
    purchasedShipping: 0,
    encargosShipping: 0,
  };
  const totalShipping =
    (Number(metrics.encargosShipping) || 0) +
    (Number(metrics.purchasedShipping) || 0);
  const totalFund =
    (Number(metrics.storeCost) || 0) +
    (Number(metrics.purchasedCost) || 0) +
    (Number(cash.balance) || 0) -
    totalShipping;
  const storeShare =
    totalFund > 0 ? ((Number(metrics.storeCost) || 0) / totalFund) * 100 : 0;
  const purchasedShare =
    totalFund > 0 ? ((Number(metrics.purchasedCost) || 0) / totalFund) * 100 : 0;

  const loading =
    overviewQuery.isLoading ||
    soldQuery.isLoading ||
    cashQuery.isLoading ||
    purchaseProductsQuery.isLoading;

  if (overviewQuery.isError || soldQuery.isError || purchaseProductsQuery.isError) {
    return (
      <Card>
        <ErrorState
          title="No se pudo cargar el panel"
          error={
            overviewQuery.error ||
            soldQuery.error ||
            purchaseProductsQuery.error
          }
          onRetry={() => {
            overviewQuery.refetch();
            soldQuery.refetch();
            purchaseProductsQuery.refetch();
          }}
        />
      </Card>
    );
  }

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      {!configuration ? (
        <Card className="border-price/25 bg-price/10">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
            <div className="flex items-start gap-3">
              <TbReportAnalytics
                size={27}
                className="mt-0.5 shrink-0 text-price"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium text-price">
                  Configura los precios del negocio
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-price/85">
                  Define el precio del Zelle y de la libra para calcular precios y ganancias.
                </p>
              </div>
            </div>
            <Link
              to="/configuracion"
              className="inline-flex h-9 items-center rounded-lg bg-price px-3 text-sm font-medium text-canvas-deep transition hover:bg-price/90"
            >
              Configurar ahora
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FundCard
          total={totalFund}
          storeCost={metrics.storeCost}
          purchasedCost={metrics.purchasedCost}
          cash={cash.balance}
          shipping={totalShipping}
        />
        <SalesGoalCard
          amount={month.amount}
          count={month.count}
          monthLabel={monthLabel}
          trend={salesTrend}
          goal={salesGoal}
        />
        <InventoryKpiCard
          label="En tienda"
          count={counts.stock}
          amount={metrics.storeCost}
          percent={storeShare}
          hint={`${formatNumber(counts.purchased)} productos en camino`}
          icon={TbTruckDelivery}
          tone="gain"
          barClass="bg-gain"
        />
        <InventoryKpiCard
          label="Comprados"
          count={counts.purchased}
          amount={metrics.purchasedCost}
          percent={purchasedShare}
          hint={`Envío pendiente: ${formatCup(metrics.purchasedShipping)}${
            counts.shipped
              ? ` · ${formatNumber(counts.shipped)} enviados`
              : ''
          }`}
          icon={TbShoppingCart}
          tone="price"
          barClass="bg-price"
        />
      </div>

      <MonthComparisonCard
        purchases={purchases}
        sales={{ total: month.amount, count: month.count }}
        monthLabel={monthLabel}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Rendimiento
              </p>
              <h2 className="mt-1 text-lg font-semibold text-ink">Ventas del periodo</h2>
              <div className="mt-2 flex flex-wrap items-end gap-3">
                <p className="text-3xl font-semibold leading-none tabular-nums text-ink">
                  {formatCup(periodTotals.amount)}
                </p>
                <span
                  className={cn(
                    'mb-1 inline-flex items-center gap-1 text-xs font-medium',
                    periodTotals.gain >= 0 ? 'text-gain' : 'text-danger',
                  )}
                >
                  {formatCup(periodTotals.gain)} de ganancia
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {formatNumber(periodTotals.count)} ventas registradas
              </p>
            </div>

            <div className="flex rounded-xl border border-line bg-canvas/40 p-1">
              {PERIODS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPeriod(option.value)}
                  aria-pressed={period === option.value}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-[11px] font-medium transition',
                    period === option.value
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="px-2 pb-3 pt-1">
            <SalesChart data={series} />
          </div>
          <div className="grid grid-cols-3 divide-x divide-line/60 border-t border-line/60">
            <div className="px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
                Ventas
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
                {formatNumber(periodTotals.count)}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
                Ganancia
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-gain">
                {formatCup(periodTotals.gain)}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
                Ticket promedio
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
                {formatCup(
                  periodTotals.count > 0
                    ? Math.round(periodTotals.amount / periodTotals.count)
                    : 0,
                )}
              </p>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <CashCard cash={cash} loading={cashQuery.isLoading} />
          <QuickActionsCard />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <RecentSalesCard sales={recent} />
        <TopCategoriesCard categories={categories} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <PendingEncargosCard encargos={data?.pendingEncargos ?? []} />
        <OpenShoppingCard shopping={data?.openShopping ?? null} />
      </div>

      <p className="text-center text-[11px] text-ink-faint">
        Panel de {displayName} · datos en vivo desde Strapi
      </p>
    </div>
  );
}
