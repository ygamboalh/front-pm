import { useEffect, useMemo, useState } from 'react';
import {
  TbArrowLeft,
  TbExternalLink,
  TbSettings,
  TbShoppingBag,
  TbShoppingCart,
  TbUsers,
} from 'react-icons/tb';
import { useQuery } from '@tanstack/react-query';
import Badge from '@/shared/components/ui/Badge';
import Card from '@/shared/components/ui/Card';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { fetchDashboardOverview } from '@/features/dashboard/api';
import { useOrders } from '@/features/orders/hooks';
import { useSalesSummary } from '@/features/productos/hooks';
import StoreAdminSell from './StoreAdminSell';
import StoreAdminSettings from './StoreAdminSettings';

function StatCard({ label, value, hint, tone = 'text-store-ink' }) {
  return (
    <div className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-store-ink-faint">
        {label}
      </p>
      <p className={`mt-1 text-lg font-semibold leading-none tabular-nums ${tone}`}>
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[10px] leading-tight text-store-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function AdminSubheader({ title, onBack }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-8 items-center gap-1 rounded-full border border-store-line bg-store-surface px-2.5 text-[10px] font-semibold text-store-ink-soft"
      >
        <TbArrowLeft size={14} aria-hidden="true" /> Administrar
      </button>
      <h1 className="text-base font-semibold text-store-ink">{title}</h1>
    </div>
  );
}

function AdminHome({ onOpen }) {
  const overviewQuery = useQuery({
    queryKey: queryKeys.dashboard.overview,
    queryFn: fetchDashboardOverview,
    staleTime: 30 * 1000,
  });
  const salesQuery = useSalesSummary();
  const ordersQuery = useOrders({ status: 'Pendiente' });
  const pendingOrders = ordersQuery.data ?? [];

  const counts = overviewQuery.data?.counts ?? {
    pending: 0,
    stock: 0,
    purchased: 0,
  };
  const today = salesQuery.data?.today ?? { count: 0, amount: 0, gain: 0 };
  const month = salesQuery.data?.month ?? { count: 0, amount: 0, gain: 0 };
  const loading = overviewQuery.isLoading || salesQuery.isLoading;

  const quickActions = useMemo(
    () => [
      {
        id: 'vender',
        label: 'Vender producto',
        description: 'Registra una venta y su cliente',
        icon: TbShoppingCart,
        primary: true,
      },
      {
        id: 'configuracion',
        label: 'Configuración',
        description: 'Precios, mensajería y WhatsApp',
        icon: TbSettings,
      },
    ],
    [],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-store-ink-faint">
            Administración
          </p>
          <h1 className="mt-0.5 text-xl font-semibold text-store-ink">
            Panel móvil
          </h1>
          <p className="mt-0.5 text-[11px] text-store-ink-muted">
            Lo esencial del negocio desde el teléfono.
          </p>
        </div>
        <Badge variant="brand-light">Admin</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <StatCard
          label="Ventas de hoy"
          value={loading ? '—' : formatCup(today.amount)}
          hint={loading ? 'Cargando…' : `${formatNumber(today.count)} ventas`}
          tone="text-store-price"
        />
        <StatCard
          label="Ganancia del mes"
          value={loading ? '—' : formatCup(month.gain)}
          hint={loading ? 'Cargando…' : `${formatNumber(month.count)} ventas`}
          tone="text-store-gain"
        />
        <StatCard
          label="En tienda"
          value={loading ? '—' : formatNumber(counts.stock)}
          hint="productos disponibles"
        />
        <StatCard
          label="Encargos pendientes"
          value={loading ? '—' : formatNumber(counts.pending)}
          hint={`${formatNumber(counts.purchased)} productos en camino`}
          tone="text-amber-600"
        />
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-store-ink">Acciones rápidas</h2>
        {pendingOrders.length > 0 ? (
          <a
            href="/pedidos"
            className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-left shadow-store-card"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <TbShoppingBag size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-store-ink">
                {formatNumber(pendingOrders.length)}{' '}
                {pendingOrders.length === 1
                  ? 'pedido nuevo'
                  : 'pedidos nuevos'}
              </span>
              <span className="block text-[10px] text-store-ink-muted">
                Clientes esperando confirmación de compra.
              </span>
            </span>
            <TbExternalLink size={16} className="shrink-0 text-emerald-700" />
          </a>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map(({ id, label, description, icon: Icon, primary }) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpen(id)}
              className={`rounded-2xl border p-3 text-left shadow-store-card transition active:scale-[0.99] ${
                primary
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-store-line bg-store-surface text-store-ink'
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  primary ? 'bg-white/15 text-white' : 'bg-store-soft text-brand-700'
                }`}
              >
                <Icon size={20} aria-hidden="true" />
              </span>
              <p className="mt-2 text-xs font-semibold leading-tight">{label}</p>
              <p
                className={`mt-0.5 text-[10px] leading-tight ${
                  primary ? 'text-white/75' : 'text-store-ink-faint'
                }`}
              >
                {description}
              </p>
            </button>
          ))}
        </div>
      </section>

      <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-store-soft text-store-ink-muted">
            <TbUsers size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-store-ink">
              Encargos, compras, caja e informes
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-store-ink-muted">
              Esas secciones siguen disponibles en el panel de escritorio por el
              momento.
            </p>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-700"
            >
              <TbExternalLink size={13} aria-hidden="true" /> Abrir panel completo
            </a>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function StoreAdminTab() {
  const [view, setView] = useState('home');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  if (view === 'vender') {
    return (
      <div className="space-y-3">
        <AdminSubheader title="Vender" onBack={() => setView('home')} />
        <StoreAdminSell />
      </div>
    );
  }

  if (view === 'configuracion') {
    return (
      <div className="space-y-3">
        <AdminSubheader title="Configuración" onBack={() => setView('home')} />
        <StoreAdminSettings />
      </div>
    );
  }

  return <AdminHome onOpen={setView} />;
}
