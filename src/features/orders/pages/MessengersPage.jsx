import { useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbPencil,
  TbPhone,
  TbPlus,
  TbTruckDelivery,
  TbUsers,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatNumber, getInitials } from '@/shared/lib/formatters';
import { useCreateStaff, useMessengers, useUpdateStaff } from '../hooks';
import StaffFormModal from '../components/StaffFormModal';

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

function MessengerCard({ messenger, onEdit }) {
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
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-ink">
                {messenger.name || 'Mensajero'}
              </p>
              {messenger.blocked ? (
                <Badge variant="danger">Bloqueado</Badge>
              ) : null}
            </div>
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
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${messenger.name}`}
            title="Editar mensajero"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-soft transition hover:bg-surface-hover"
          >
            <TbPencil size={17} aria-hidden="true" />
          </button>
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
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const messengers = messengersQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (messenger) => {
    setEditing(messenger);
    setFormOpen(true);
  };

  const handleSubmit = async (values) => {
    try {
      if (editing) {
        await updateStaff.mutateAsync({
          documentId: editing.documentId || editing.id,
          values,
        });
        toast.success('Mensajero actualizado');
      } else {
        await createStaff.mutateAsync(values);
        toast.success('Mensajero creado');
      }
      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo guardar el mensajero'),
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Mensajeros"
        description="Gestiona las cuentas de mensajeros, sus pedidos y ganancias."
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
            <Button size="sm" onClick={openCreate}>
              <TbPlus size={20} aria-hidden="true" /> Nuevo mensajero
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
            Crea el primer mensajero con el botón de arriba. Podrá iniciar
            sesión en la tienda y ver sus pedidos asignados.
          </p>
          <Button className="mt-4" onClick={openCreate}>
            <TbPlus size={20} aria-hidden="true" /> Nuevo mensajero
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {messengers.map((messenger) => (
            <MessengerCard
              key={messenger.documentId || messenger.id}
              messenger={messenger}
              onEdit={() => openEdit(messenger)}
            />
          ))}
        </div>
      )}

      <StaffFormModal
        open={formOpen}
        role="mensajero"
        staff={editing}
        loading={createStaff.isPending || updateStaff.isPending}
        onClose={() => {
          if (!createStaff.isPending && !updateStaff.isPending) {
            setFormOpen(false);
            setEditing(null);
          }
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
