import { TbChartBar } from 'react-icons/tb';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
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
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { useReports } from '../hooks';
import MonthlyReportsSection from '../components/MonthlyReportsSection';

const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

function formatPercent(value) {
  return `${percentFormatter.format(Number(value) || 0)} %`;
}

function valueTone(value) {
  return (Number(value) || 0) >= 0 ? 'text-gain' : 'text-danger';
}

function percentTone(value) {
  return (Number(value) || 0) >= 0 ? 'text-percent' : 'text-danger';
}

function capitalize(value) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function TotalRow({ children }) {
  return (
    <tfoot className="bg-surface-raised/60 text-xs">
      <TableRow className="hover:bg-transparent">{children}</TableRow>
    </tfoot>
  );
}

function SalesByCategoryCard({ data, monthLabel }) {
  return (
    <Card>
      <CardHeader
        title="Ventas del mes por categoría"
        description="Costo, recuperación y margen real de los productos vendidos."
        actions={<Badge variant="brand">{monthLabel}</Badge>}
      />
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Categoría</TableHeaderCell>
            <TableHeaderCell align="right">Artículos</TableHeaderCell>
            <TableHeaderCell align="right">Costo</TableHeaderCell>
            <TableHeaderCell align="right">Recuperado</TableHeaderCell>
            <TableHeaderCell align="right">Ganancia</TableHeaderCell>
            <TableHeaderCell align="right">% margen</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.sold.totals.count === 0 ? (
            <TableEmpty
              colSpan={6}
              icon={TbChartBar}
              title="Sin ventas este mes"
              description="Las ventas del mes aparecerán aquí agrupadas por categoría."
            />
          ) : (
            data.sold.rows.map((row) => (
              <TableRow key={row.category}>
                <TableCell className="font-medium text-ink">
                  <span className="inline-flex items-center gap-1.5">
                    <CategoryIcon category={row.category} className="text-ink-muted" />
                    {row.category}
                  </span>
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {formatNumber(row.count)}
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {formatCup(row.cost)}
                </TableCell>
                <TableCell
                  align="right"
                  className="whitespace-nowrap font-semibold tabular-nums !text-price"
                >
                  {formatCup(row.amount)}
                </TableCell>
                <TableCell
                  align="right"
                  className={cn(
                    'whitespace-nowrap font-semibold tabular-nums',
                    valueTone(row.gain),
                  )}
                >
                  {formatCup(row.gain)}
                </TableCell>
                <TableCell
                  align="right"
                  className={cn(
                    'whitespace-nowrap font-semibold tabular-nums',
                    percentTone(row.percent),
                  )}
                >
                  {formatPercent(row.percent)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TotalRow>
          <TableCell className="font-semibold text-ink">Total</TableCell>
          <TableCell align="right" className="font-semibold tabular-nums text-ink">
            {formatNumber(data.sold.totals.count)}
          </TableCell>
          <TableCell align="right" className="font-semibold tabular-nums text-ink">
            {formatCup(data.sold.totals.cost)}
          </TableCell>
          <TableCell
            align="right"
            className="font-semibold tabular-nums !text-price"
          >
            {formatCup(data.sold.totals.amount)}
          </TableCell>
          <TableCell
            align="right"
            className={cn(
              'font-semibold tabular-nums',
              valueTone(data.sold.totals.gain),
            )}
          >
            {formatCup(data.sold.totals.gain)}
          </TableCell>
          <TableCell
            align="right"
            className={cn(
              'font-semibold tabular-nums',
              percentTone(data.sold.totals.percent),
            )}
          >
            {formatPercent(data.sold.totals.percent)}
          </TableCell>
        </TotalRow>
      </Table>
    </Card>
  );
}

export default function InformesMensualesPage() {
  const reportQuery = useReports();
  const data = reportQuery.data;
  const monthLabel = capitalize(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(
      new Date(),
    ),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="General"
        title="Informes mensuales"
        description="Cierres mensuales, ganancia neta y ventas del mes por categoría."
        actions={<Badge variant="brand">{monthLabel}</Badge>}
      />

      <MonthlyReportsSection />

      {reportQuery.isError ? (
        <ErrorState
          title="No se pudieron cargar las ventas del mes"
          error={reportQuery.error}
          onRetry={reportQuery.refetch}
        />
      ) : reportQuery.isLoading || !data ? (
        <Card>
          <CardHeader
            title="Ventas del mes por categoría"
            description="Costo, recuperación y margen real de los productos vendidos."
            actions={<Badge variant="brand">{monthLabel}</Badge>}
          />
          <div className="space-y-3 p-5" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        </Card>
      ) : (
        <SalesByCategoryCard data={data} monthLabel={monthLabel} />
      )}
    </div>
  );
}
