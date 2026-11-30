import {
  TbCalendar,
  TbPackage,
  TbPhoto,
  TbTruckDelivery,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import Card from '@/shared/components/ui/Card';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { formatCup, formatDate } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { resolveStoreImage } from '../api';
import { useStoreHistory } from '../hooks';

function HistoryItem({ item, kind }) {
  const image = resolveStoreImage(item.image);

  return (
    <article className="flex gap-2.5 rounded-2xl border border-store-line bg-store-surface p-2.5">
      <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-store-soft">
        {image ? (
          <img
            src={image}
            alt={item.description || (kind === 'encargo' ? 'Encargo' : 'Compra')}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <TbPhoto size={26} className="text-store-ink-faint" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-xs font-semibold leading-snug text-store-ink">
            {item.description || (kind === 'encargo' ? 'Encargo' : 'Compra')}
          </p>
          <Badge variant={deliveredStatusVariant(item.status)}>
            {item.status || 'Pendiente'}
          </Badge>
        </div>

        <p className="mt-0.5 truncate text-[10px] text-store-ink-muted">
          {item.category || 'Sin categoría'}
          {item.shopName ? ` · ${item.shopName}` : ''}
        </p>

        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold tabular-nums text-store-price">
            {formatCup(item.price)}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-store-ink-muted">
            <TbCalendar size={11} aria-hidden="true" />
            {item.date ? formatDate(item.date) : 'Sin fecha'}
          </span>
        </div>

        <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-store-ink-faint">
          <TbTruckDelivery size={11} aria-hidden="true" />
          {item.deliveredAt
            ? `Entregado: ${formatDate(item.deliveredAt)}`
            : 'Entrega pendiente'}
        </p>
      </div>
    </article>
  );
}

function HistorySection({ title, count, icon: Icon, items, kind, emptyText }) {
  return (
    <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Icon size={17} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-store-ink">{title}</h2>
            <p className="text-[10px] text-store-ink-muted">
              Asociado a tu número de teléfono
            </p>
          </div>
        </div>
        <Badge variant="brand-light">{count}</Badge>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-store-line bg-store-soft/50 px-3 py-4 text-center text-[11px] text-store-ink-muted">
          {emptyText}
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {items.map((item) => (
            <HistoryItem key={item.id} item={item} kind={kind} />
          ))}
        </div>
      )}
    </Card>
  );
}

export default function StoreProfileHistory() {
  const historyQuery = useStoreHistory();
  const encargos = historyQuery.data?.encargos ?? [];

  if (historyQuery.isLoading) {
    return <Skeleton light className="h-32 rounded-3xl" />;
  }

  if (historyQuery.isError) {
    return (
      <Card className="!border-store-line !bg-store-surface p-4 text-center shadow-store-card">
        <p className="text-xs font-medium text-store-ink">
          No se pudieron cargar tus encargos
        </p>
        <p className="mt-1 text-[11px] text-store-ink-muted">
          Inténtalo de nuevo en unos segundos.
        </p>
      </Card>
    );
  }

  return (
    <HistorySection
      title="Mis encargos"
      count={encargos.length}
      icon={TbPackage}
      items={encargos}
      kind="encargo"
      emptyText="Todavía no tienes encargos asociados a tu teléfono."
    />
  );
}
