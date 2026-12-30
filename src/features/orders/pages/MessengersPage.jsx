import {
  TbBrandWhatsapp,
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbPhone,
  TbTruckDelivery,
  TbUsers,
} from 'react-icons/tb';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { formatCup, formatNumber, getInitials } from '@/shared/lib/formatters';
import { useMessengers } from '../hooks';

function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function MessengerStat({ icon: Icon, label, value, hint, tone = 'text-ink' }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/40 px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        <Icon size={15} className="text-ink-faint" aria-hidden="true" />
        <p className="text-[9px] font-medium uppercase tracking-wide text-ink-faint">
          {label}
        </p>
      </div>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${tone}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[10px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

function MessengerCard({ messenger }) {
  const phone = phoneDigits(messenger.phone);
  const callHref = phone ? `tel:${messenger.phone}` : null;
  const whatsappHref =
    phone.length >= 8
      ? `https://wa.me/${phone.length === 8 ? `53${phone}` : phone}`
      : null;

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD400] to-amber-400 text-sm font-bold text-slate-900 shadow-sm">
            {getInitials(messenger.name) || 'M'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {messenger.name || 'Mensajero'}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
              <TbPhone size={13} aria-hidden="true" />
              {messenger.phone || 'Sin teléfono'}
            </p>
            {messenger.email ? (
              <p className="mt-0.5 truncate text-[10px] text-ink-faint">
                {messenger.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {callHref ? (
            <a
              href={callHref}
              aria-label={`Llamar a ${messenger.name}`}
              title="Llamar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700"
            >
              <TbPhone size={17} aria-hidden="true" />
            </a>
          ) : null}
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp a ${messenger.name}`}
              title="WhatsApp"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366] text-white transition hover:bg-[#1ebe5b]"
            >
              <TbBrandWhatsapp size={19} aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <MessengerStat
          icon={TbTruckDelivery}
          label="Pedidos activos"
          value={formatNumber(messenger.activeOrders)}
          hint="Por entregar"
          tone={
            Number(messenger.activeOrders) > 0 ? 'text-price' : 'text-ink'
          }
        />
        <MessengerStat
          icon={TbCheck}
          label="Entregados"
          value={formatNumber(messenger.deliveredOrders)}
          hint="Historial total"
          tone="text-gain"
        />
        <MessengerStat
          icon={TbCalendarMonth}
          label="Ganancia acumulada"
          value={formatCup(messenger.totalEarned)}
          hint="Entregas realizadas"
          tone="text-gain"
        />
        <MessengerStat
          icon={TbCash}
          label="Por pagar"
          value={formatCup(messenger.pendingPayment)}
          hint="Pendiente de liquidar"
          tone={
            Number(messenger.pendingPayment) > 0
              ? 'text-price'
              : 'text-ink-faint'
          }
        />
        <MessengerStat
          icon={TbCash}
          label="Pagado"
          value={formatCup(messenger.paid)}
          hint="Ya liquidado"
          tone="text-ink"
        />
      </div>
    </Card>
  );
}

export default function MessengersPage() {
  const messengersQuery = useMessengers();
  const messengers = messengersQuery.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Mensajeros"
        description="Ficha de cada mensajero, pedidos y control de ganancias."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              {formatNumber(messengers.length)} mensajeros
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => messengersQuery.refetch()}
              loading={messengersQuery.isFetching}
            >
              Actualizar
            </Button>
          </div>
        }
      />

      {messengersQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : messengers.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <TbUsers size={44} className="mx-auto text-ink-faint" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">
            Todavía no hay mensajeros
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
            Crea un usuario en Strapi con el rol <strong>mensajero</strong>,
            completa su nombre y teléfono, y aparecerá aquí junto con sus
            pedidos y ganancias.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {messengers.map((messenger) => (
            <MessengerCard
              key={messenger.documentId || messenger.id}
              messenger={messenger}
            />
          ))}
        </div>
      )}
    </div>
  );
}
