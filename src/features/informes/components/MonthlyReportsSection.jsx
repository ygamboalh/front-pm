import { useEffect, useMemo, useState } from 'react';
import {
  TbCalendarMonth,
  TbCash,
  TbChartBar,
  TbCheck,
  TbLock,
  TbPackage,
  TbTruckDelivery,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import ErrorState from '@/shared/components/ui/ErrorState';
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
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatDate, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { currentPeriod, monthKeyOf } from '../monthly';
import {
  useCloseMonthlyReport,
  useMonthlyReportPreview,
  useMonthlyReports,
  useSaveMonthlyGoal,
} from '../hooks';

const DEFAULT_SALES_GOAL = 4000000;
const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});
const monthFormatter = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
});

function formatMonth(year, month) {
  const label = monthFormatter.format(new Date(year, month - 1, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatPercent(value) {
  return `${percentFormatter.format(Number(value) || 0)} %`;
}

function goalPercent(sales, goal) {
  const goalNumber = Number(goal) || 0;
  return goalNumber > 0 ? (Number(sales) || 0) / goalNumber * 100 : 0;
}

function toneForNumber(value) {
  return (Number(value) || 0) >= 0 ? 'text-gain' : 'text-danger';
}

function MetricCard({ label, value, hint, tone = 'text-ink' }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/40 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      <p className={cn('mt-1 text-lg font-semibold tabular-nums', tone)}>
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-[10px] leading-snug text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export default function MonthlyReportsSection() {
  const { year, month } = currentPeriod();
  const currentKey = monthKeyOf(year, month);
  const monthLabel = formatMonth(year, month);

  const reportsQuery = useMonthlyReports();
  const previewQuery = useMonthlyReportPreview(year, month);
  const saveGoal = useSaveMonthlyGoal();
  const closeMonth = useCloseMonthlyReport();

  const reports = useMemo(
    () => reportsQuery.data ?? [],
    [reportsQuery.data],
  );
  const currentReport = reports.find((report) => report.monthKey === currentKey);
  const isClosed = Boolean(currentReport?.isClosed);
  const preview = previewQuery.data;
  const metrics = isClosed ? currentReport : preview;

  const storedGoal =
    Number(currentReport?.salesGoal) > 0
      ? Number(currentReport.salesGoal)
      : DEFAULT_SALES_GOAL;
  const [goalInput, setGoalInput] = useState(String(storedGoal));
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  useEffect(() => {
    setGoalInput(String(storedGoal));
  }, [storedGoal, currentKey]);

  const goalValue =
    Math.round(Number(goalInput) || 0) > 0
      ? Math.round(Number(goalInput) || 0)
      : storedGoal;
  const progress = metrics ? goalPercent(metrics.totalSales, goalValue) : 0;

  const closedReports = useMemo(
    () =>
      reports
        .filter((report) => report.isClosed)
        .sort((left, right) => right.monthKey.localeCompare(left.monthKey)),
    [reports],
  );

  const comparisonRows = useMemo(() => {
    const rows = [];

    if (!isClosed && preview) {
      rows.push({
        ...preview,
        monthKey: currentKey,
        year,
        month,
        salesGoal: goalValue,
        isClosed: false,
        live: true,
      });
    }

    for (const report of closedReports) {
      rows.push({
        ...report,
        live: false,
      });
    }

    return rows;
  }, [closedReports, currentKey, goalValue, isClosed, month, preview, year]);

  const handleSaveGoal = async () => {
    if (Number(goalInput) <= 0) {
      toast.error('Indica una meta de ventas mayor que 0');
      return;
    }

    try {
      await saveGoal.mutateAsync({ year, month, salesGoal: goalValue });
      toast.success('Meta mensual guardada');
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo guardar la meta mensual'),
      );
    }
  };

  const handleCloseMonth = async () => {
    if (!preview) return;

    try {
      await closeMonth.mutateAsync({
        year,
        month,
        salesGoal: goalValue,
        metrics: preview,
      });
      toast.success('Mes cerrado');
      setConfirmCloseOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo cerrar el mes'));
    }
  };

  const loadingCurrent =
    (reportsQuery.isLoading || (!isClosed && previewQuery.isLoading)) &&
    !metrics;

  return (
    <>
      <Card>
        <CardHeader
          title="Cierres mensuales"
          description="Cierra cada mes para guardar sus resultados y compararlos contra tu meta."
          actions={
            <Badge variant={isClosed ? 'neutral' : 'brand'}>
              {monthLabel} · {isClosed ? 'Cerrado' : 'En curso'}
            </Badge>
          }
        />

        <div className="space-y-5 p-5">
          {reportsQuery.isError ? (
            <ErrorState
              title="No se pudieron cargar los cierres mensuales"
              error={reportsQuery.error}
              onRetry={reportsQuery.refetch}
            />
          ) : (
            <>
              <section className="rounded-xl border border-line bg-canvas/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <TbCalendarMonth size={19} className="text-brand-300" />
                      {monthLabel}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant={isClosed ? 'neutral' : 'brand'}>
                        {isClosed ? (
                          <>
                            <TbCheck size={13} aria-hidden="true" /> Cerrado
                          </>
                        ) : (
                          <>
                            <TbChartBar size={13} aria-hidden="true" /> En curso
                          </>
                        )}
                      </Badge>
                      {isClosed && currentReport?.closedAt ? (
                        <span className="text-[11px] text-ink-muted">
                          Cerrado el {formatDate(currentReport.closedAt)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 max-w-xl text-[11px] leading-relaxed text-ink-muted">
                      {isClosed
                        ? 'Los resultados de este mes quedaron guardados. Los meses cerrados no se pueden reabrir.'
                        : 'Puedes ajustar la meta del mes antes de cerrarlo. Al cerrar el mes se guardará una foto de los resultados y no se podrá reabrir.'}
                    </p>
                  </div>

                  {!isClosed ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="w-44">
                        <Input
                          label="Meta de ventas del mes"
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1000"
                          prefix="$"
                          value={goalInput}
                          onChange={(event) => setGoalInput(event.target.value)}
                        />
                      </div>
                      <Button
                        variant="secondary"
                        onClick={handleSaveGoal}
                        loading={saveGoal.isPending}
                        disabled={closeMonth.isPending}
                      >
                        Guardar meta
                      </Button>
                      <Button
                        onClick={() => setConfirmCloseOpen(true)}
                        disabled={
                          previewQuery.isLoading ||
                          previewQuery.isError ||
                          !preview ||
                          closeMonth.isPending
                        }
                        title={
                          previewQuery.isError
                            ? 'No se pudo calcular la vista previa del mes'
                            : undefined
                        }
                      >
                        <TbLock size={18} aria-hidden="true" /> Cerrar mes
                      </Button>
                    </div>
                  ) : null}
                </div>
              </section>

              {loadingCurrent ? (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 w-full" />
                  ))}
                </div>
              ) : !isClosed && previewQuery.isError ? (
                <ErrorState
                  title="No se pudo calcular la vista previa del mes"
                  error={previewQuery.error}
                  onRetry={previewQuery.refetch}
                />
              ) : metrics ? (
                <>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    <MetricCard
                      label="Ventas del mes"
                      value={formatCup(metrics.totalSales)}
                      hint={`${formatNumber(metrics.salesCount)} ventas`}
                      tone="text-price"
                    />
                    <MetricCard
                      label="Meta del mes"
                      value={formatCup(goalValue)}
                      hint={`${formatPercent(progress)} de la meta`}
                      tone={progress >= 100 ? 'text-gain' : 'text-percent'}
                    />
                    <MetricCard
                      label="Ganancia real"
                      value={formatCup(metrics.realGain)}
                      hint={`Margen ${formatPercent(metrics.marginPercent)}`}
                      tone={toneForNumber(metrics.realGain)}
                    />
                    <MetricCard
                      label="Inversión recuperada"
                      value={formatCup(metrics.recoveredInvestment)}
                      hint="Dinero recuperado por ventas del mes"
                      tone="text-gain"
                    />
                    <MetricCard
                      label="Inversión en compras"
                      value={formatCup(metrics.purchaseInvestment)}
                      hint={`${formatNumber(metrics.purchaseCount)} productos comprados`}
                      tone="text-price"
                    />
                    <MetricCard
                      label="Fondo total al cierre"
                      value={formatCup(metrics.totalFund)}
                      hint={`Caja ${formatCup(metrics.cashBalance)} · Tienda ${formatCup(metrics.storeInventory)} · En camino ${formatCup(metrics.purchasedInventory)} · Envíos ${formatCup(metrics.pendingShipping)}`}
                      tone={toneForNumber(metrics.totalFund)}
                    />
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-canvas/30 px-3 py-2">
                      <TbCash size={17} className="shrink-0 text-gain" />
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-faint">
                          Costo de ventas
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-ink">
                          {formatCup(metrics.salesCost)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-canvas/30 px-3 py-2">
                      <TbPackage size={17} className="shrink-0 text-price" />
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-faint">
                          Inventario en tienda
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-ink">
                          {formatCup(metrics.storeInventory)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-canvas/30 px-3 py-2">
                      <TbTruckDelivery size={17} className="shrink-0 text-percent" />
                      <div>
                        <p className="text-[9px] uppercase tracking-wide text-ink-faint">
                          Envíos pendientes
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-ink">
                          {formatCup(metrics.pendingShipping)}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    Comparativa por meses
                  </h3>
                  <span className="text-[11px] text-ink-muted">
                    {formatNumber(closedReports.length)} meses cerrados
                  </span>
                </div>

                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Mes</TableHeaderCell>
                      <TableHeaderCell align="right">Ventas</TableHeaderCell>
                      <TableHeaderCell align="right">Meta</TableHeaderCell>
                      <TableHeaderCell align="right">% meta</TableHeaderCell>
                      <TableHeaderCell align="right">Ganancia real</TableHeaderCell>
                      <TableHeaderCell align="right">Inv. recuperada</TableHeaderCell>
                      <TableHeaderCell align="right">Fondo total</TableHeaderCell>
                      <TableHeaderCell align="right">Clientes registrados</TableHeaderCell>
                      <TableHeaderCell align="right">Pedidos entregados</TableHeaderCell>
                      <TableHeaderCell>Estado</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {comparisonRows.length === 0 ? (
                      <TableEmpty
                        colSpan={10}
                        icon={TbChartBar}
                        title="Todavía no hay cierres"
                        description="Cuando cierres el mes actual, aparecerá aquí junto a los próximos meses cerrados."
                      />
                    ) : (
                      comparisonRows.map((row) => {
                        const rowProgress = goalPercent(
                          row.totalSales,
                          row.salesGoal,
                        );
                        return (
                          <TableRow key={row.monthKey}>
                            <TableCell className="font-medium text-ink">
                              <p>{formatMonth(row.year, row.month)}</p>
                              {row.live ? (
                                <p className="text-[10px] text-ink-faint">
                                  Vista previa en vivo
                                </p>
                              ) : null}
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              <p className="font-semibold text-price">
                                {formatCup(row.totalSales)}
                              </p>
                              <p className="text-[10px] text-ink-faint">
                                {formatNumber(row.salesCount)} ventas
                              </p>
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {formatCup(row.salesGoal)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'font-semibold tabular-nums',
                                rowProgress >= 100
                                  ? 'text-gain'
                                  : 'text-percent',
                              )}
                            >
                              {formatPercent(rowProgress)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'font-semibold tabular-nums',
                                toneForNumber(row.realGain),
                              )}
                            >
                              {formatCup(row.realGain)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap font-semibold tabular-nums text-gain"
                            >
                              {formatCup(row.recoveredInvestment)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                toneForNumber(row.totalFund),
                              )}
                            >
                              {formatCup(row.totalFund)}
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {formatNumber(row.registeredClients ?? 0)}
                            </TableCell>
                            <TableCell align="right" className="tabular-nums">
                              {formatNumber(row.deliveredOrders ?? 0)}
                            </TableCell>
                            <TableCell>
                              <Badge variant={row.isClosed ? 'neutral' : 'brand'}>
                                {row.isClosed ? 'Cerrado' : 'En curso'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmCloseOpen}
        onClose={() => {
          if (!closeMonth.isPending) setConfirmCloseOpen(false);
        }}
        onConfirm={handleCloseMonth}
        title="Cerrar mes"
        description={`Se guardarán los resultados de ${monthLabel} y el mes quedará cerrado permanentemente. No se podrá reabrir después.`}
        confirmLabel="Sí, cerrar mes"
        loading={closeMonth.isPending}
      />
    </>
  );
}
