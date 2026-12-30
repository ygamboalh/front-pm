import { useMemo, useState } from 'react';
import {
  TbCalendarMonth,
  TbCash,
  TbCheck,
  TbDownload,
  TbPackage,
  TbPhoto,
  TbShare3,
  TbShoppingBag,
  TbTag,
  TbWallet,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Badge from '@/shared/components/ui/Badge';
import { formatCup } from '@/shared/lib/formatters';
import GestorBoard from '../components/GestorBoard';
import { buildGestorSampleProducts } from '../gestorSample';

const SAMPLE_STEPS = [
  'Elige un producto en Disponible, Próximamente o en tus productos asignados.',
  'Revisa el precio, tu comisión estimada y envía la solicitud de venta.',
  'El administrador confirma el precio final y cierra la venta.',
  'Cuando tengas comisiones disponibles, pulsa Solicitar pago.',
];

const SAMPLE_SALES = [
  {
    id: 'req-1',
    code: 'GS-EJEMPLO-01',
    productName: 'Tenis deportivos negros 42',
    status: 'Pendiente',
    price: 18000,
    commission: 900,
    mode: 'Sin producto',
  },
  {
    id: 'req-2',
    code: 'GS-EJEMPLO-AC',
    productName: 'Tenis deportivos negros 41',
    status: 'Aceptada',
    price: 17500,
    commission: 875,
    mode: 'Con producto',
    requiresDelivery: true,
    deliveryStatus: 'En camino',
    deliveryAddress: 'Calle 14 entre 1 y 2, Niquero',
  },
  {
    id: 'sale-2',
    code: 'GS-EJEMPLO-02',
    productName: 'Reloj inteligente serie 9',
    status: 'Cerrada',
    paymentStatus: 'Por pagar',
    price: 15000,
    commission: 750,
    percent: 5,
  },
  {
    id: 'sale-3',
    code: 'GS-EJEMPLO-03',
    productName: 'Bocina Bluetooth portátil',
    status: 'Cerrada',
    paymentStatus: 'Pagada',
    price: 20000,
    commission: 1000,
    percent: 5,
  },
  {
    id: 'sale-4',
    code: 'GS-EJEMPLO-04',
    productName: 'Cartera de mano color negro',
    status: 'Rechazada',
    reason: 'El producto ya estaba reservado',
  },
];

const SAMPLE_PAYMENTS = [
  {
    id: 'pay-1',
    code: 'GP-EJEMPLO-01',
    amount: 3600,
    status: 'Solicitada',
    detail: '3 ventas · Solicitud enviada',
  },
  {
    id: 'pay-2',
    code: 'GP-EJEMPLO-02',
    amount: 7200,
    status: 'Cerrada',
    detail: 'Pago mensual · Listo para recibir',
  },
];

export default function GestorPreviewPage() {
  const sampleProducts = useMemo(() => buildGestorSampleProducts(), []);
  const [manualOpen, setManualOpen] = useState(true);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Vista gestor"
        description="Vista previa de la app del gestor con manual, solicitudes, comisiones y pagos de ejemplo."
        actions={<Badge variant="percent">Datos de ejemplo</Badge>}
      />

      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-[11px] leading-snug text-violet-800">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <strong className="text-[11px]">ML</strong>
          </span>
          <div>
            <p className="font-semibold">Gestora de ejemplo · María López</p>
            <p className="mt-0.5 text-[10px] text-violet-700">
              Datos ficticios para revisar el diseño completo de la pestaña Mi
              gestoría.
            </p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-store-ink">Mi gestoría</h1>
            <p className="text-xs text-store-ink-muted">
              Productos, solicitudes de venta, comisiones y pagos
            </p>
          </div>
          <Badge variant="percent">2 activos</Badge>
        </div>

        <section className="rounded-2xl border border-brand-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-3 shadow-store-card">
          <button
            type="button"
            onClick={() => setManualOpen((current) => !current)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
                <TbTag size={16} aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs font-semibold text-store-ink">
                  Cómo gestionar una venta
                </span>
                <span className="block text-[10px] text-store-ink-muted">
                  Manual rápido · toca para{' '}
                  {manualOpen ? 'ocultar' : 'abrir'}
                </span>
              </span>
            </span>
            <Badge variant="brand-light" className="!px-2 !py-0.5 !text-[9px]">
              {manualOpen ? 'Ocultar' : 'Ver pasos'}
            </Badge>
          </button>
          {manualOpen ? (
            <ol className="mt-3 space-y-1.5 border-t border-brand-100 pt-3">
              {SAMPLE_STEPS.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2 text-[10px] leading-snug text-store-ink-soft"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold text-white">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <TbPhoto size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-store-ink">
                Vista intermedia del producto (ejemplo)
              </h2>
              <p className="text-[10px] text-store-ink-muted">
                Imagen completa, descargar, compartir y solicitar venta
              </p>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl border border-store-line bg-store-surface shadow-store-card">
            <div className="relative aspect-[4/5] bg-store-soft">
              <img
                src="/hero-shop.jpg"
                alt="Producto de ejemplo"
                className="h-full w-full object-cover"
              />
              <span className="absolute left-3 top-3">
                <Badge variant="success-light">Disponible</Badge>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 border-b border-store-line p-2.5">
              <button
                type="button"
                onClick={() =>
                  toast('Vista previa: se abriría la imagen completa')
                }
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-1 text-[9px] font-semibold text-store-ink-soft"
              >
                <TbPhoto size={14} aria-hidden="true" /> Ver completa
              </button>
              <button
                type="button"
                onClick={() =>
                  toast('Vista previa: se descargaría la imagen del producto')
                }
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-1 text-[9px] font-semibold text-store-ink-soft"
              >
                <TbDownload size={14} aria-hidden="true" /> Descargar
              </button>
              <button
                type="button"
                onClick={() =>
                  toast('Vista previa: se compartiría el enlace del producto')
                }
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-1 text-[9px] font-semibold text-store-ink-soft"
              >
                <TbShare3 size={14} aria-hidden="true" /> Compartir
              </button>
            </div>
            <div className="space-y-2 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-store-ink-faint">
                Zapatos de hombre
              </p>
              <h3 className="text-lg font-semibold leading-snug text-store-ink">
                Tenis deportivos negros 42
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-store-soft p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
                    Precio de venta
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-store-price">
                    {formatCup(18000)}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-700">
                    Tu comisión (5%)
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-store-gain">
                    {formatCup(900)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  toast(
                    'Vista previa: aquí se abriría la solicitud de venta con envío opcional',
                  )
                }
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-store-gain text-xs font-semibold text-white shadow-sm"
              >
                <TbShoppingBag size={18} aria-hidden="true" /> Solicitar venta
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <TbWallet size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-store-ink">
                Mis comisiones
              </h2>
              <p className="text-[10px] text-store-ink-muted">
                Comisión actual: 5% de la venta · sin envío
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-2.5">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-emerald-700">
                Disponible
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums text-store-gain">
                {formatCup(9500)}
              </p>
              <p className="text-[8px] text-emerald-700/80">Para solicitar</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-2.5">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-amber-700">
                Solicitado
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums text-amber-800">
                {formatCup(3600)}
              </p>
              <p className="text-[8px] text-amber-700/80">En revisión</p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-2.5">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-sky-700">
                Listo / pagado
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums text-sky-800">
                {formatCup(7200)}
              </p>
              <p className="text-[8px] text-sky-700/80">
                Para recibir o recibido
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              toast('Vista previa: aquí se abre la solicitud de pago')
            }
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-[11px] font-semibold text-white shadow-sm"
          >
            <TbCash size={16} aria-hidden="true" /> Solicitar pago (
            {formatCup(9500)})
          </button>

          <div className="space-y-2">
            {SAMPLE_PAYMENTS.map((payment) => (
              <div
                key={payment.id}
                className="flex items-start justify-between gap-2 rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-store-ink">
                    {formatCup(payment.amount)} ·{' '}
                    {payment.status === 'Cerrada'
                      ? 'Listo para recibir'
                      : 'Solicitud enviada'}
                  </p>
                  <p className="mt-0.5 text-[10px] text-store-ink-muted">
                    {payment.code} · {payment.detail}
                  </p>
                </div>
                <Badge
                  variant={
                    payment.status === 'Cerrada'
                      ? 'success-light'
                      : 'warning-light'
                  }
                  className="!shrink-0 !px-1.5 !py-0 !text-[9px]"
                >
                  {payment.status === 'Cerrada'
                    ? 'Listo para recibir'
                    : payment.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <TbCalendarMonth size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-store-ink">
                Mis solicitudes y ventas
              </h2>
              <p className="text-[10px] text-store-ink-muted">
                1 pendiente · 2 cerradas
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {SAMPLE_SALES.map((sale) => (
              <article
                key={sale.id}
                className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-xs font-semibold text-store-ink">
                      {sale.productName}
                    </p>
                    <p className="mt-0.5 text-[9px] text-store-ink-faint">
                      {sale.code}
                      {sale.mode ? ` · ${sale.mode}` : ''}
                    </p>
                  </div>
                  <Badge
                    variant={
                      sale.status === 'Cerrada'
                        ? 'success-light'
                        : sale.status === 'Pendiente'
                          ? 'warning-light'
                          : sale.status === 'Aceptada'
                            ? 'brand-light'
                            : 'danger-light'
                    }
                    className="!shrink-0 !px-1.5 !py-0 !text-[9px]"
                  >
                    {sale.status}
                  </Badge>
                </div>
                {sale.price ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-store-ink-muted">
                    <span>
                      {sale.status === 'Cerrada'
                        ? `Precio final ${formatCup(sale.price)}`
                        : `Precio ref. ${formatCup(sale.price)}`}
                    </span>
                    <span className="font-semibold text-store-gain">
                      Comisión {formatCup(sale.commission)}
                    </span>
                  </div>
                ) : null}
                {sale.status === 'Aceptada' ? (
                  <p className="mt-1.5 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[10px] leading-snug text-sky-800">
                    Solicitud aceptada por el administrador. El producto está
                    reservado y seguro para tu venta.
                  </p>
                ) : null}
                {sale.requiresDelivery ? (
                  <p className="mt-1.5 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[10px] leading-snug text-orange-800">
                    <strong>Con envío a domicilio</strong> ·{' '}
                    {sale.deliveryStatus || 'Por asignar'} ·{' '}
                    {sale.deliveryAddress}
                  </p>
                ) : null}
                {sale.status === 'Cerrada' ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={
                        sale.paymentStatus === 'Pagada'
                          ? 'success-light'
                          : 'warning-light'
                      }
                      className="!px-1.5 !py-0 !text-[9px]"
                    >
                      {sale.paymentStatus}
                    </Badge>
                    <span className="text-[9px] text-store-ink-faint">
                      {sale.percent}% · sin envío
                    </span>
                  </div>
                ) : null}
                {sale.reason ? (
                  <p className="mt-1.5 text-[10px] text-rose-600">
                    {sale.reason}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <TbPackage size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-store-ink">
                Mis productos asignados
              </h2>
              <p className="text-[10px] text-store-ink-muted">
                Envía la solicitud de venta desde aquí si ya tienes el producto
              </p>
            </div>
          </div>

          <GestorBoard
            products={sampleProducts}
            preview
            commissionPercent={5}
            gestorName="María López · Gestora de ejemplo"
            onRequestSale={(product) =>
              toast(
                `Vista previa: aquí se abriría la solicitud de venta de "${product.description}"`,
              )
            }
            onReserve={(product) =>
              toast(
                `Vista previa: aquí se abriría la reserva de "${product.description}"`,
              )
            }
            onRelease={(product) =>
              toast(
                `Vista previa: aquí se liberaría la reserva de "${product.description}"`,
              )
            }
          />
        </section>

        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[10px] leading-snug text-emerald-900">
          <TbCheck size={16} className="shrink-0" aria-hidden="true" />
          <span>
            <strong>Vista de ejemplo.</strong> Los productos, solicitudes,
            comisiones y pagos son ficticios para revisar el diseño.
          </span>
        </div>
      </div>
    </div>
  );
}
