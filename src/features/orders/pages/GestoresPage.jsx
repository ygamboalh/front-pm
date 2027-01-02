import { useState } from 'react';
import {
  TbBrandWhatsapp,
  TbCash,
  TbCheck,
  TbClock,
  TbPackage,
  TbPencil,
  TbPhone,
  TbPlus,
  TbShoppingBag,
  TbUsers,
  TbWallet,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatNumber, getInitials } from '@/shared/lib/formatters';
import { useCreateStaff, useGestores, useUpdateStaff } from '../hooks';
import StaffFormModal from '../components/StaffFormModal';
import GestorProductsModal from '../components/GestorProductsModal';

function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function GestorStat({ icon: Icon, label, value, hint, tone = 'text-ink' }) {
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

function GestorCard({ gestor, onEdit, onManage }) {
  const phone = phoneDigits(gestor.phone);
  const callHref = phone ? `tel:${gestor.phone}` : null;
  const whatsappHref =
    phone.length >= 8
      ? `https://wa.me/${phone.length === 8 ? `53${phone}` : phone}`
      : null;

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-300 to-emerald-500 text-sm font-bold text-slate-900 shadow-sm">
            {getInitials(gestor.name) || 'G'}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-ink">
                {gestor.name || 'Gestor de venta'}
              </p>
              {gestor.blocked ? (
                <Badge variant="danger">Bloqueado</Badge>
              ) : null}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
              <TbPhone size={13} aria-hidden="true" />
              {gestor.phone || 'Sin teléfono'}
            </p>
            {gestor.email ? (
              <p className="mt-0.5 truncate text-[10px] text-ink-faint">
                {gestor.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {callHref ? (
            <a
              href={callHref}
              aria-label={`Llamar a ${gestor.name}`}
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
              aria-label={`WhatsApp a ${gestor.name}`}
              title="WhatsApp"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366] text-white transition hover:bg-[#1ebe5b]"
            >
              <TbBrandWhatsapp size={19} aria-hidden="true" />
            </a>
          ) : null}
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${gestor.name}`}
            title="Editar gestor"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-soft transition hover:bg-surface-hover"
          >
            <TbPencil size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <GestorStat
          icon={TbShoppingBag}
          label="Productos activos"
          value={formatNumber(gestor.activeProducts)}
          hint={`${formatNumber(gestor.reservedProducts)} reservados`}
          tone={
            Number(gestor.activeProducts) > 0 ? 'text-price' : 'text-ink'
          }
        />
        <GestorStat
          icon={TbCheck}
          label="Ventas"
          value={formatNumber(gestor.soldProducts)}
          hint="Ventas registradas"
          tone="text-gain"
        />
        <GestorStat
          icon={TbCash}
          label="Ganancia acumulada"
          value={formatCup(gestor.totalProfit)}
          hint="Margen del gestor"
          tone="text-gain"
        />
        <GestorStat
          icon={TbWallet}
          label="Ya recibido"
          value={formatCup(gestor.totalReceived)}
          hint="Pagos cerrados"
          tone="text-brand-300"
        />
        <GestorStat
          icon={TbClock}
          label="Por recibir"
          value={formatCup(gestor.pendingProfit)}
          hint="Pendiente de pago"
          tone={
            Number(gestor.pendingProfit) > 0 ? 'text-price' : 'text-ink-faint'
          }
        />
        <GestorStat
          icon={TbCash}
          label="Entregado al negocio"
          value={formatCup(gestor.businessReceived)}
          hint="Dinero recibido"
          tone="text-ink"
        />
        <GestorStat
          icon={TbClock}
          label="Reservados"
          value={formatNumber(gestor.reservedProducts)}
          hint="Separados para clientes"
          tone={
            Number(gestor.reservedProducts) > 0 ? 'text-price' : 'text-ink-faint'
          }
        />
        <GestorStat
          icon={TbPackage}
          label="Valor activo"
          value={formatCup(gestor.activeSaleValue)}
          hint={`Mínimo negocio ${formatCup(gestor.activeMinValue)}`}
          tone="text-ink"
        />
      </div>

      <div className="mt-3 flex justify-end">
        <Button size="sm" variant="secondary" onClick={onManage}>
          <TbPackage size={17} aria-hidden="true" /> Productos y ventas
        </Button>
      </div>
    </Card>
  );
}

export default function GestoresPage() {
  const gestoresQuery = useGestores();
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [managing, setManaging] = useState(null);
  const gestores = gestoresQuery.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (gestor) => {
    setEditing(gestor);
    setFormOpen(true);
  };

  const handleSubmit = async (values) => {
    try {
      if (editing) {
        await updateStaff.mutateAsync({
          documentId: editing.documentId || editing.id,
          values,
        });
        toast.success('Gestor actualizado');
      } else {
        await createStaff.mutateAsync(values);
        toast.success('Gestor creado');
      }
      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar el gestor'));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Gestores de venta"
        description="Gestiona las cuentas de gestores, sus productos, reservas y ventas."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              {formatNumber(gestores.length)} gestores
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => gestoresQuery.refetch()}
              loading={gestoresQuery.isFetching}
            >
              Actualizar
            </Button>
            <Button size="sm" onClick={openCreate}>
              <TbPlus size={20} aria-hidden="true" /> Nuevo gestor
            </Button>
          </div>
        }
      />

      {gestoresQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-72 w-full rounded-lg" />
          ))}
        </div>
      ) : gestores.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <TbUsers size={44} className="mx-auto text-ink-faint" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-ink">
            Todavía no hay gestores de venta
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
            Crea el primer gestor con el botón de arriba. Podrá iniciar sesión
            en la tienda, ver sus productos, reservar unidades y compartir
            enlaces.
          </p>
          <Button className="mt-4" onClick={openCreate}>
            <TbPlus size={20} aria-hidden="true" /> Nuevo gestor
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {gestores.map((gestor) => (
            <GestorCard
              key={gestor.documentId || gestor.id}
              gestor={gestor}
              onEdit={() => openEdit(gestor)}
              onManage={() => setManaging(gestor)}
            />
          ))}
        </div>
      )}

      <StaffFormModal
        open={formOpen}
        role="gestor"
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

      <GestorProductsModal
        gestor={managing}
        onClose={() => setManaging(null)}
      />
    </div>
  );
}
