import { useMemo, useState } from 'react';
import {
  TbChevronLeft,
  TbChevronRight,
  TbReceipt,
  TbTrendingDown,
  TbTrendingUp,
} from 'react-icons/tb';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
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
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { formatPurchaseStatusBreakdown } from '@/shared/lib/purchases';
import { cn } from '@/shared/lib/cn';
import { buildExpenseReport } from '../reports';

const COLUMNS = 5;

const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

const monthFormatter = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
});

function formatPercent(value) {
  return `${percentFormatter.format(Number(value) || 0)} %`;
}

function formatMonthLabel(date) {
  const label = monthFormatter.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function ReportStat({ label, value, hint, tone = 'text-ink', icon: Icon }) {
  return (
    <div className="rounded-lg border border-line bg-canvas/40 px-4 py-3">
      <div className="flex items-center gap-1.5">
        {Icon ? <Icon size={21} className="text-ink-faint" aria-hidden="true" /> : null}
        <p className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
          {label}
        </p>
      </div>
      <p className={cn('mt-1 text-lg font-semibold tabular-nums', tone)}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export default function ExpenseCategoryReport({
  movements = [],
  purchaseProducts = [],
  loading = false,
  error = false,
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const report = useMemo(
    () =>
      buildExpenseReport(movements, {
        year: cursor.getFullYear(),
        month: cursor.getMonth(),
        purchaseProducts,
      }),
    [movements, cursor, purchaseProducts],
  );

  const totalRecords = report.count + report.purchaseCount;
  const hasExpenses = totalRecords > 0;

  if (error) return null;

  const now = new Date();
  const isCurrentMonth =
    cursor.getFullYear() === now.getFullYear() && cursor.getMonth() === now.getMonth();
  const monthLabel = formatMonthLabel(cursor);

  const shiftMonth = (delta) => {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };

  const goToCurrentMonth = () => {
    const today = new Date();
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const variation = report.variation;
  const variationValue =
    variation === null
      ? '—'
      : `${variation > 0 ? '+' : ''}${percentFormatter.format(variation)} %`;
  const variationTone =
    variation === null || variation === 0
      ? 'text-ink'
      : variation > 0
        ? 'text-danger'
        : 'text-gain';
  const variationHint =
    report.previousTotal > 0
      ? `Mes anterior: ${formatCup(report.previousTotal)}`
      : 'Sin gastos el mes anterior';

  return (
    <Card>
      <CardHeader
        title="Gastos por categoría"
        description={`Distribución mensual de los gastos: ${monthLabel.toLowerCase()}. Solo los operativos restan en la ganancia neta.`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {!isCurrentMonth ? (
              <Button size="sm" variant="ghost" onClick={goToCurrentMonth}>
                Mes actual
              </Button>
            ) : null}
            <div className="flex items-center rounded-lg border border-line bg-surface-raised">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mes anterior"
                title="Mes anterior"
                className="rounded-l-lg p-2 text-ink-muted transition hover:bg-surface-hover hover:text-ink"
              >
                <TbChevronLeft size={20} aria-hidden="true" />
              </button>
              <span className="min-w-[132px] px-2 text-center text-sm font-medium text-ink">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                disabled={isCurrentMonth}
                aria-label="Mes siguiente"
                title="Mes siguiente"
                className="rounded-r-lg p-2 text-ink-muted transition hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-muted"
              >
                <TbChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-4 p-5" aria-hidden="true">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[74px]" />
            ))}
          </div>
          <Skeleton className="h-44" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 px-5 pt-5 sm:grid-cols-2 xl:grid-cols-4">
            <ReportStat
              label="Total del mes"
              value={formatCup(report.total)}
              hint={`${formatNumber(report.count)} ${report.count === 1 ? 'gasto de caja' : 'gastos de caja'} · ${formatNumber(report.purchaseCount)} ${report.purchaseCount === 1 ? 'producto comprado' : 'productos comprados'}`}
              tone="text-danger"
              icon={TbTrendingDown}
            />
            <ReportStat
              label="Gastos operativos"
              value={formatCup(report.operatingTotal)}
              hint="Casa, aduana, impuestos, familia, devoluciones y otros"
              tone="text-danger"
              icon={TbTrendingDown}
            />
            <ReportStat
              label="No afectan ganancia neta"
              value={formatCup(report.nonOperatingTotal)}
              hint="Compra USD, envíos, compras de inventario y retiros"
              icon={TbReceipt}
            />
            <ReportStat
              label="Vs. mes anterior"
              value={variationValue}
              hint={variationHint}
              tone={variationTone}
              icon={variation !== null && variation < 0 ? TbTrendingDown : TbTrendingUp}
            />
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Categoría</TableHeaderCell>
                <TableHeaderCell>Afecta ganancia neta</TableHeaderCell>
                <TableHeaderCell align="right">Movimientos</TableHeaderCell>
                <TableHeaderCell align="right">Monto</TableHeaderCell>
                <TableHeaderCell align="right">% del mes</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!hasExpenses ? (
                <TableEmpty
                  colSpan={COLUMNS}
                  icon={TbReceipt}
                  title="Sin gastos este mes"
                  description={`No hay gastos registrados en ${monthLabel.toLowerCase()}.`}
                />
              ) : (
                report.rows.map((row) => (
                  <TableRow key={row.category}>
                    <TableCell className="font-medium text-ink">
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        {row.category}
                        {row.automatic ? (
                          <span
                            className="rounded-full bg-surface-raised px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-faint ring-1 ring-inset ring-line"
                            title="Calculado desde los productos comprados en el mes"
                          >
                            Auto
                          </span>
                        ) : null}
                      </span>
                      {row.automatic ? (
                        <span className="mt-0.5 block text-[10px] font-normal text-ink-faint">
                          {formatPurchaseStatusBreakdown(row.statuses) ||
                            'Sin productos comprados'}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.affectsNetProfit ? 'danger' : 'neutral'}
                        className="!px-2 !py-0 !text-[10px]"
                      >
                        {row.affectsNetProfit ? 'Sí' : 'No'}
                      </Badge>
                    </TableCell>
                    <TableCell
                      align="right"
                      className="tabular-nums"
                      title={row.automatic ? 'Productos comprados' : undefined}
                    >
                      {formatNumber(row.count)}
                    </TableCell>
                    <TableCell
                      align="right"
                      className={cn(
                        'whitespace-nowrap font-semibold tabular-nums',
                        row.amount > 0 ? '!text-danger' : 'text-ink-faint',
                      )}
                    >
                      {formatCup(row.amount)}
                    </TableCell>
                    <TableCell align="right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="w-14 text-right tabular-nums text-ink-soft">
                          {formatPercent(row.share)}
                        </span>
                        <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-line/70 sm:block">
                          <span
                            className="block h-full rounded-full bg-danger"
                            style={{ width: `${Math.max(0, Math.min(100, row.share))}%` }}
                          />
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {hasExpenses ? (
              <tfoot className="bg-surface-raised/60 text-xs">
                <TableRow className="hover:bg-transparent">
                  <TableCell className="font-semibold text-ink">Total</TableCell>
                  <TableCell />
                  <TableCell align="right" className="font-semibold tabular-nums text-ink">
                    {formatNumber(totalRecords)}
                  </TableCell>
                  <TableCell
                    align="right"
                    className="whitespace-nowrap font-semibold tabular-nums !text-danger"
                  >
                    {formatCup(report.total)}
                  </TableCell>
                  <TableCell align="right" className="font-semibold tabular-nums text-ink">
                    {formatPercent(100)}
                  </TableCell>
                </TableRow>
              </tfoot>
            ) : null}
          </Table>
        </div>
      )}
    </Card>
  );
}
