import { useMemo, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbBuildingBank,
  TbExternalLink,
  TbPackage,
  TbPlaneDeparture,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { formatCup, formatDate, formatNumber, formatUsd } from '@/shared/lib/formatters';
import { SENT_BY_LABELS } from '@/shared/lib/constants';
import { normalizeWhatsAppNumber, resolveStoreImage } from '../api';

function buildEncargarMessage(item) {
  const base = `Hola, quiero encargar "${item.name}"`;
  const price = Number(item.finalPrice) > 0
    ? ` por ${formatCup(item.finalPrice)}`
    : '';
  const link = item.link ? `\n${item.link}` : '';

  return `${base}${price}.${link}`;
}

function CategoryChips({ categories, value, counts, onChange }) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      <button
        type="button"
        onClick={() => onChange('')}
        className={
          value === ''
            ? 'shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
            : 'shrink-0 rounded-full border border-store-line bg-store-surface px-3 py-1.5 text-[11px] font-medium text-store-ink-soft'
        }
      >
        Todas
      </button>

      {categories.map((category) => {
        const active = category === value;

        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(active ? '' : category)}
            className={
              active
                ? 'inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
                : 'inline-flex shrink-0 items-center gap-1 rounded-full border border-store-line bg-store-surface px-3 py-1.5 text-[11px] font-medium text-store-ink-soft'
            }
          >
            <CategoryIcon category={category} size={14} />
            <span>{category}</span>
            <span
              className={
                active ? 'text-[10px] text-white/75' : 'text-[10px] text-store-ink-faint'
              }
            >
              {formatNumber(counts[category] ?? 0)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DataRow({ label, value, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[9px] font-semibold uppercase tracking-[0.08em] text-store-ink-faint">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-[11px] font-medium leading-snug text-store-ink">
        {value || '—'}
      </dd>
    </div>
  );
}

function PriceDetails({ item, transferPercent }) {
  return (
    <div className="space-y-0.5">
      <div className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-base font-semibold tabular-nums text-store-price">
          {formatCup(item.finalPrice)}
        </span>
        {item.priceZelle ? (
          <span className="text-[11px] font-semibold tabular-nums text-store-ink-soft">
            {formatNumber(item.priceZelle)}{' '}
            <span className="text-[9px] font-medium text-store-ink-muted">
              zelle
            </span>
          </span>
        ) : null}
      </div>
      {transferPercent > 0 ? (
        <p className="inline-flex items-center gap-1 text-[9px] font-medium leading-tight text-store-percent">
          <TbBuildingBank size={11} aria-hidden="true" />
          Transferencia {transferPercent}%
        </p>
      ) : null}
    </div>
  );
}

function EncargarCard({ item, whatsappNumber, transferPercent }) {
  const image = resolveStoreImage(
    item.imageLarge || item.image || item.imageThumb,
  );
  const digits = normalizeWhatsAppNumber(whatsappNumber);
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(
        buildEncargarMessage(item),
      )}`
    : null;

  return (
    <article className="overflow-hidden rounded-2xl border border-store-line bg-store-surface shadow-store-card">
      <div className="relative aspect-[4/3] w-full bg-store-soft">
        {image ? (
          <img
            src={image}
            alt={item.name || 'Producto por encargar'}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
            <TbPackage size={42} aria-hidden="true" />
          </span>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2">
          {item.shopName ? (
            <span className="rounded-full bg-slate-900/75 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white backdrop-blur">
              {item.shopName}
            </span>
          ) : null}
          {item.category ? (
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-store-ink-soft backdrop-blur">
              {item.category}
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 p-3">
        <h2 className="text-sm font-semibold leading-snug text-store-ink">
          {item.name || 'Producto por encargar'}
        </h2>

        {item.description ? (
          <div className="rounded-xl border border-store-line bg-store-soft/50 p-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-store-ink-faint">
              Descripción
            </p>
            <p className="mt-1 whitespace-pre-line break-words text-[11px] leading-relaxed text-store-ink-muted">
              {item.description}
            </p>
          </div>
        ) : null}

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-store-line bg-store-soft/50 p-2.5">
          <DataRow label="Categoría" value={item.category} />
          <DataRow label="Tienda" value={item.shopName} />
          <DataRow label="Precio tienda" value={formatUsd(item.shopPrice)} />
          <DataRow
            label="Peso"
            value={`${formatNumber(item.weight)} lb`}
          />
          <DataRow
            label="Enviado por"
            value={SENT_BY_LABELS[item.sentBy] || item.sentBy}
          />
          <DataRow
            label="Entrega estimada"
            value={`${formatNumber(item.deliveredTime)} días`}
          />
          <DataRow
            label="Publicado"
            value={item.postedDate ? formatDate(item.postedDate) : ''}
          />
          <DataRow
            label="Precio final"
            value={
              <PriceDetails item={item} transferPercent={transferPercent} />
            }
          />
        </dl>

        <div className="flex items-center gap-2">
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" /> Encargar por WhatsApp
            </a>
          ) : null}
          {item.link ? (
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-soft px-3 py-2 text-[11px] font-medium text-store-ink-soft transition hover:text-store-ink"
            >
              <TbExternalLink size={15} aria-hidden="true" /> Abrir enlace
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function StoreEncargarTab({
  items = [],
  whatsappNumber = '',
  transferPercent = 0,
}) {
  const [category, setCategory] = useState('');

  const categories = useMemo(
    () =>
      [...new Set(items.map((item) => item.category).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, 'es'),
      ),
    [items],
  );

  const counts = useMemo(() => {
    const result = {};

    items.forEach((item) => {
      if (!item.category) return;
      result[item.category] = (result[item.category] ?? 0) + 1;
    });

    return result;
  }, [items]);

  const filtered = category
    ? items.filter((item) => item.category === category)
    : items;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">Encargar</h1>
          <p className="text-xs text-store-ink-muted">
            {formatNumber(filtered.length)}{' '}
            {filtered.length === 1
              ? 'producto para pedir'
              : 'productos para pedir'}
          </p>
        </div>
        <Badge variant="brand-light">{formatNumber(filtered.length)}</Badge>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800">
        <TbPlaneDeparture size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>Pídelo por WhatsApp y nosotros lo compramos.</span>
      </div>

      {categories.length > 0 ? (
        <CategoryChips
          categories={categories}
          value={category}
          counts={counts}
          onChange={setCategory}
        />
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          {category
            ? `No hay productos en la categoría ${category}.`
            : 'Todavía no hay productos para encargar. Vuelve pronto.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((item) => (
            <EncargarCard
              key={item.id}
              item={item}
              whatsappNumber={whatsappNumber}
              transferPercent={transferPercent}
            />
          ))}
        </div>
      )}
    </div>
  );
}
