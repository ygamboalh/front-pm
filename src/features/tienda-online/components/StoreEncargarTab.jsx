import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbDownload,
  TbExternalLink,
  TbPackage,
  TbPlaneDeparture,
  TbShieldLock,
  TbShare3,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { formatNumber } from '@/shared/lib/formatters';
import { SENT_BY_LABELS } from '@/shared/lib/constants';
import {
  normalizeWhatsAppNumber,
  resolveStoreImage,
  storeShareUrl,
} from '../api';

function buildEncargarMessage(item) {
  const base = `Hola, quiero encargar "${item.name}". ¿Cuál es el precio según la tienda?`;
  const link = item.link ? `\n${item.link}` : '';

  return `${base}${link}`;
}

const STORE_APPS = [
  {
    key: 'shein',
    name: 'Shein',
    logo: '/stores/shein.svg',
    appUrl: 'https://play.google.com/store/apps/details?id=com.zzkko',
  },
  {
    key: 'amazon',
    name: 'Amazon',
    logo: '/stores/amazon.svg',
    appUrl:
      'https://play.google.com/store/apps/details?id=com.amazon.mShop.android.shopping',
  },
  {
    key: 'ebay',
    name: 'eBay',
    logo: '/stores/ebay.svg',
    appUrl: 'https://play.google.com/store/apps/details?id=com.ebay.mobile',
  },
  {
    key: 'temu',
    name: 'Temu',
    logo: '/stores/temu.svg',
    appUrl:
      'https://play.google.com/store/apps/details?id=com.einnovation.temu',
  },
  {
    key: 'aliexpress',
    name: 'AliExpress',
    logo: '/stores/aliexpress.svg',
    appUrl:
      'https://play.google.com/store/apps/details?id=com.alibaba.aliexpresshd',
  },
  {
    key: 'walmart',
    name: 'Walmart',
    logo: '/stores/walmart.svg',
    appUrl:
      'https://play.google.com/store/apps/details?id=com.walmart.android',
  },
];

function storeLogo(store, resources = []) {
  const match = resources.find((resource) =>
    String(resource?.name || '')
      .toLowerCase()
      .includes(store.key),
  );

  if (match) return resolveStoreImage(match.url || match.thumb);
  return store.logo;
}

function HowItWorks({ resources = [] }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-store-line bg-store-surface shadow-store-card">
      <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-store-surface px-4 pb-4 pt-3.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-orange-800">
          <TbPlaneDeparture size={13} aria-hidden="true" />
          Guía de encargos
        </span>
        <h2 className="mt-2 text-lg font-semibold leading-tight text-store-ink">
          ¿Cómo encargar?
        </h2>
        <p className="mt-0.5 text-[11px] leading-snug text-store-ink-muted">
          Tú eliges el producto en tu tienda favorita; nosotros lo compramos y
          te lo traemos.
        </p>

        <ol className="mt-3 space-y-2">
          {[
            'Descarga la app de la tienda y activa una VPN para abrirla.',
            'Busca el producto y copia el enlace de la publicación.',
            'Envíanos el enlace por WhatsApp y te confirmamos el precio.',
            'Cuando lo apruebes, lo compramos y te avisamos al llegar.',
          ].map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-2 text-[11px] leading-snug text-store-ink-soft"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-store-surface text-[10px] font-bold text-brand-700 ring-1 ring-store-line">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11px] leading-snug text-amber-900">
          <TbShieldLock
            size={17}
            className="mt-0.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p>
            <strong>Importante:</strong> para abrir estas apps desde Cuba
            necesitas una <strong>VPN activa</strong>.
          </p>
        </div>
      </div>

      <div className="border-t border-store-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-store-ink-faint">
            Tiendas disponibles
          </p>
          <span className="text-[10px] text-store-ink-faint">
            {STORE_APPS.length} tiendas
          </span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          {STORE_APPS.map((store) => (
            <a
              key={store.key}
              href={store.appUrl}
              target="_blank"
              rel="noreferrer"
              title={`Descargar ${store.name} desde Google Play`}
              className="group flex min-w-0 items-center gap-2 rounded-2xl border border-store-line bg-store-surface p-2 transition hover:border-brand-300 hover:bg-store-soft/60"
            >
              <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-store-line/70">
                <img
                  src={storeLogo(store, resources)}
                  alt={`Logo de ${store.name}`}
                  className="max-h-6 w-full object-contain"
                  loading="lazy"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-semibold text-store-ink">
                  {store.name}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-medium text-brand-700">
                  <TbDownload size={12} aria-hidden="true" />
                  Descargar app
                </span>
              </span>
            </a>
          ))}
        </div>

        <p className="mt-2 text-[9px] leading-snug text-store-ink-faint">
          Descarga desde Google Play. Si usas iPhone, busca la app en App Store.
        </p>
      </div>
    </section>
  );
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

function EncargarCard({ item, whatsappNumber, highlighted = false, onShare }) {
  const cardRef = useRef(null);
  const image = resolveStoreImage(
    item.imageLarge || item.image || item.imageThumb,
  );
  const digits = normalizeWhatsAppNumber(whatsappNumber);
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(
        buildEncargarMessage(item),
      )}`
    : null;

  useEffect(() => {
    if (!highlighted) return;
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  return (
    <article
      ref={cardRef}
      className={`overflow-hidden rounded-2xl border bg-store-surface shadow-store-card ${
        highlighted
          ? 'border-brand-500 ring-2 ring-brand-500/30'
          : 'border-store-line'
      }`}
    >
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
          <div className="col-span-2 rounded-lg bg-store-surface px-2.5 py-2 ring-1 ring-inset ring-store-line">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.08em] text-store-ink-faint">
              Precio
            </dt>
            <dd className="mt-0.5 text-[11px] font-semibold text-store-ink">
              Según precio de tienda
            </dd>
          </div>
          <DataRow label="Categoría" value={item.category} />
          <DataRow label="Tienda" value={item.shopName} />
          <DataRow
            label="Enviado por"
            value={SENT_BY_LABELS[item.sentBy] || item.sentBy}
          />
          <DataRow
            label="Entrega estimada"
            value={`${formatNumber(item.deliveredTime)} días`}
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
          {onShare && item.publicCode ? (
            <button
              type="button"
              onClick={() => onShare(item)}
              aria-label="Compartir encargo"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-store-line bg-store-soft text-store-ink-soft transition hover:text-store-ink"
            >
              <TbShare3 size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function StoreEncargarTab({
  items = [],
  whatsappNumber = '',
  highlightCode = '',
  resources = [],
}) {
  const [category, setCategory] = useState('');
  const activeHighlight = String(highlightCode || '').trim();

  useEffect(() => {
    if (activeHighlight) setCategory('');
  }, [activeHighlight]);

  const handleShare = async (item) => {
    const url = storeShareUrl(item?.publicCode);
    if (!url) return;

    const payload = {
      title: item?.name || 'Producto por encargo',
      text: 'Mira este encargo en Primera Mano',
      url,
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  };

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

      <HowItWorks resources={resources} />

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
              highlighted={
                Boolean(activeHighlight) &&
                item.publicCode === activeHighlight
              }
              onShare={handleShare}
            />
          ))}
        </div>
      )}
    </div>
  );
}
