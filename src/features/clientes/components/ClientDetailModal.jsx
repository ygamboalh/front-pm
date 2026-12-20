import {
  TbBrandWhatsapp,
  TbCalendar,
  TbMail,
  TbMapPin,
  TbPackage,
  TbPencil,
  TbPhone,
  TbShoppingBag,
  TbStar,
  TbTruckDelivery,
  TbUserCircle,
} from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { formatCup, formatDate, formatNumber, getInitials } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { resolveStoreImage } from '@/features/tienda-online/api';

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-1.5 rounded-lg border border-line/70 bg-canvas/40 px-2 py-1.5">
      <Icon size={13} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[8px] font-semibold uppercase tracking-wide text-ink-faint">
          {label}
        </p>
        <p className="truncate text-[10px] font-medium text-ink-soft">{value || '—'}</p>
      </div>
    </div>
  );
}

function StatBox({ label, value, hint, tone = 'text-ink' }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/40 px-2.5 py-1.5">
      <p className="text-[8px] font-semibold uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      <p className={`mt-0.5 text-sm font-semibold leading-none tabular-nums ${tone}`}>
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 truncate text-[9px] text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

function HistoryItem({ item, kind }) {
  const image = resolveStoreImage(item.image);
  const delivered = item.deliveredAt
    ? `Entregado ${formatDate(item.deliveredAt)}`
    : item.status === 'Cancelada'
      ? 'Cancelado'
      : 'Entrega pendiente';

  return (
    <article className="flex gap-2 rounded-xl border border-line/70 bg-canvas/40 p-2">
      <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-raised">
        {image ? (
          <img
            src={image}
            alt={item.productName || item.description}
            className="h-full w-full object-cover"
          />
        ) : (
          <TbPackage size={20} className="text-ink-faint" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-1">
          <p className="line-clamp-1 text-[10px] font-semibold text-ink">
            {item.productName || item.description}
          </p>
          <Badge variant={deliveredStatusVariant(item.status)} className="!px-1.5 !py-0 !text-[9px]">
            {item.status}
          </Badge>
        </div>

        <p className="truncate text-[9px] text-ink-faint">
          {kind === 'order' ? item.code : item.shopName || 'Encargo'}
          {item.productCategory || item.category
            ? ` · ${item.productCategory || item.category}`
            : ''}
        </p>

        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[11px] font-semibold tabular-nums text-price">
            {formatCup(
              kind === 'order'
                ? (item.total ?? item.productPrice)
                : item.price,
            )}
          </span>
          <span className="text-[9px] text-ink-muted">
            {formatDate(kind === 'order' ? item.createdAt : item.date)}
          </span>
        </div>

        <p className="flex items-center gap-1 text-[9px] text-ink-faint">
          <TbTruckDelivery size={10} aria-hidden="true" />
          {delivered}
        </p>

        {kind === 'order' && item.deliveryAddress ? (
          <p className="flex items-center gap-1 truncate text-[9px] text-ink-faint">
            <TbMapPin size={10} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{item.deliveryAddress}</span>
          </p>
        ) : null}

        {kind === 'order' && Number(item.discountPercent) > 0 ? (
          <p className="truncate text-[9px] font-medium text-gain">
            {item.discountLabel || 'Descuento'} {item.discountPercent}%: -
            {formatCup(item.discountAmount)}
          </p>
        ) : null}

        {kind === 'order' && Number(item.pointsEarned) > 0 ? (
          <p className="text-[9px] font-medium text-brand-300">
            +{formatNumber(item.pointsEarned)} puntos
          </p>
        ) : null}
      </div>
    </article>
  );
}

function HistorySection({ icon: Icon, title, count, items, kind, extra }) {
  return (
    <section>
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon size={15} className="text-brand-300" aria-hidden="true" />
        <h3 className="text-xs font-semibold text-ink">{title}</h3>
        <Badge variant="neutral" className="!px-1.5 !py-0 !text-[9px]">
          {formatNumber(count)}
        </Badge>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-2 py-3 text-center text-[10px] text-ink-muted">
          Sin registros.
        </p>
      ) : (
        <div className="space-y-1.5">
          {items.map((item) => (
            <HistoryItem key={item.id} item={item} kind={kind} />
          ))}
          {extra > 0 ? (
            <p className="text-[9px] text-ink-faint">
              y {formatNumber(extra)} más en el historial
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}

export default function ClientDetailModal({ open, onClose, client, onEdit }) {
  if (!client) return null;

  const avatar = resolveStoreImage(client.avatar);
  const phoneDigits = String(client.phone || '').replace(/\D/g, '');
  const whatsappHref = phoneDigits ? `https://wa.me/${phoneDigits}` : null;
  const recentOrders = (client.recentOrders ?? []).slice(0, 3);
  const recentEncargos = (client.recentEncargos ?? []).slice(0, 3);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client.name || 'Cliente'}
      description="Ficha completa del cliente, compras, encargos y lealtad."
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          {onEdit ? (
            <Button onClick={onEdit}>
              <TbPencil size={20} /> Editar cliente
            </Button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className="space-y-2">
          <section className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface-raised/50 p-2.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-500/15 text-base font-semibold text-brand-200">
              {avatar ? (
                <img src={avatar} alt={client.name} className="h-full w-full object-cover" />
              ) : (
                getInitials(client.name) || <TbUserCircle size={24} />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{client.name}</p>
              <p className="text-[10px] text-ink-muted">
                @{client.username || 'sin-usuario'}
              </p>
              <div className="mt-0.5 flex flex-wrap gap-1">
                <Badge variant="brand" className="!px-1.5 !py-0 !text-[9px]">
                  {client.category || 'Sin categoría'}
                </Badge>
                <Badge
                  variant={client.blocked ? 'danger' : 'success'}
                  className="!px-1.5 !py-0 !text-[9px]"
                >
                  {client.blocked
                    ? 'Bloqueado'
                    : client.confirmed
                      ? 'Activo'
                      : 'Sin confirmar'}
                </Badge>
              </div>
            </div>

            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                aria-label="Contactar por WhatsApp"
                title="Contactar por WhatsApp"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gain text-white"
              >
                <TbBrandWhatsapp size={16} aria-hidden="true" />
              </a>
            ) : null}
          </section>

          <section className="grid grid-cols-2 gap-1.5">
            <StatBox
              label="Compras"
              value={formatNumber(client.totalPurchases)}
              hint={`${formatNumber(client.ordersCount)} pedidos`}
            />
            <StatBox
              label="Gasto total"
              value={formatCup(client.totalSpent)}
              tone="text-price"
              hint="Compras entregadas"
            />
            <StatBox
              label="Puntos"
              value={formatNumber(client.earnedPoints)}
              tone="text-brand-300"
            />
            <StatBox
              label="Beneficios"
              value={formatCup(client.totalDiscount || 0)}
              tone="text-gain"
              hint="En descuentos"
            />
          </section>

          <section className="grid grid-cols-2 gap-1.5">
            <InfoRow icon={TbPhone} label="Teléfono" value={client.phone} />
            <InfoRow icon={TbMail} label="Correo" value={client.email} />
            <InfoRow
              icon={TbCalendar}
              label="Registro"
              value={client.registerDate ? formatDate(client.registerDate) : '—'}
            />
            <InfoRow
              icon={TbStar}
              label="Referidos"
              value={`${formatNumber(client.referredCount)} · ${client.givenReferalCode || 'Sin código'}`}
            />
            <InfoRow icon={TbTruckDelivery} label="Última compra" value={client.lastOrderAt ? formatDate(client.lastOrderAt) : '—'} />
            <InfoRow icon={TbTruckDelivery} label="Última entrega" value={client.lastDeliveredAt ? formatDate(client.lastDeliveredAt) : '—'} />
          </section>

          <section className="rounded-xl border border-line bg-canvas/30 p-2">
            <p className="text-[8px] font-semibold uppercase tracking-wide text-ink-faint">
              Descuentos disponibles
            </p>
            <div className="mt-1 grid grid-cols-4 gap-1">
              <div className="rounded-lg bg-surface-raised px-1.5 py-1">
                <p className="text-[8px] text-ink-faint">Bienvenida</p>
                <p className="text-xs font-semibold text-ink">{client.firstDiscount ?? 0}%</p>
              </div>
              <div className="rounded-lg bg-surface-raised px-1.5 py-1">
                <p className="text-[8px] text-ink-faint">Bronce</p>
                <p className="text-xs font-semibold text-ink">{client.bronceDiscount ?? 0}%</p>
              </div>
              <div className="rounded-lg bg-surface-raised px-1.5 py-1">
                <p className="text-[8px] text-ink-faint">Plata</p>
                <p className="text-xs font-semibold text-percent">{client.silverDiscount ?? 0}%</p>
              </div>
              <div className="rounded-lg bg-surface-raised px-1.5 py-1">
                <p className="text-[8px] text-ink-faint">Oro</p>
                <p className="text-xs font-semibold text-price">{client.goldDiscount ?? 0}%</p>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-2">
          <HistorySection
            icon={TbShoppingBag}
            title="Últimos pedidos"
            count={client.ordersCount}
            items={recentOrders}
            kind="order"
            extra={Math.max(0, client.ordersCount - recentOrders.length)}
          />
          <HistorySection
            icon={TbPackage}
            title="Últimos encargos"
            count={client.encargosCount}
            items={recentEncargos}
            kind="encargo"
            extra={Math.max(0, client.encargosCount - recentEncargos.length)}
          />
        </div>
      </div>
    </Modal>
  );
}
