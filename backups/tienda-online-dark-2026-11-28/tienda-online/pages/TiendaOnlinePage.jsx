import { useEffect, useMemo, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbFilterOff,
  TbPackage,
  TbSearch,
  TbWorld,
  TbX,
} from 'react-icons/tb';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Card from '@/shared/components/ui/Card';
import CategoryIcon from '@/shared/components/CategoryIcon';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { APP_NAME } from '@/shared/lib/constants';
import { formatNumber } from '@/shared/lib/formatters';
import StoreCategoryFab from '../components/StoreCategoryFab';
import StoreProductCard from '../components/StoreProductCard';
import StoreImageModal from '../components/StoreImageModal';
import StoreVideoModal from '../components/StoreVideoModal';
import { useStorefront } from '../hooks';
import { groupStorefrontProducts, normalizeWhatsAppNumber } from '../api';

const INITIAL_VISIBLE = 12;
const SORT_OPTIONS = [
  { value: 'featured', label: 'Destacados' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
];

function StoreSection({
  id,
  title,
  description,
  tone,
  products,
  whatsappNumber,
  transferPercent,
  visible,
  onShowMore,
  onWatchVideo,
  onViewImage,
  totalCount,
  emptyText,
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="text-xs text-ink-muted">{description}</p>
        </div>
        <Badge variant={tone}>
          {formatNumber(totalCount ?? products.length)}
        </Badge>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface/60 px-4 py-10 text-center text-xs text-ink-muted">
          {emptyText}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.slice(0, visible).map((product) => (
              <StoreProductCard
                key={product.id}
                product={product}
                whatsappNumber={whatsappNumber}
                transferPercent={transferPercent}
                onWatchVideo={onWatchVideo}
                onViewImage={onViewImage}
              />
            ))}
          </div>

          {products.length > visible ? (
            <div className="flex justify-center pt-1">
              <Button variant="secondary" onClick={onShowMore}>
                Ver más (
                {formatNumber(
                  products
                    .slice(visible)
                    .reduce((total, item) => total + (item.quantity ?? 1), 0),
                )}{' '}
                restantes)
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

function StoreSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mt-3 h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TiendaOnlinePage() {
  const storefrontQuery = useStorefront();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [visibleAvailable, setVisibleAvailable] = useState(INITIAL_VISIBLE);
  const [visibleComing, setVisibleComing] = useState(INITIAL_VISIBLE);
  const [videoProduct, setVideoProduct] = useState(null);
  const [imageProduct, setImageProduct] = useState(null);

  useEffect(() => {
    document.title = `Tienda online · ${APP_NAME}`;
  }, []);

  useEffect(() => {
    setVisibleAvailable(INITIAL_VISIBLE);
    setVisibleComing(INITIAL_VISIBLE);
  }, [search, category, sortBy]);

  const data = storefrontQuery.data;
  const whatsappNumber = data?.whatsappNumber ?? '';
  const transferPercent = Number(data?.transferPercent) || 0;
  const waDigits = normalizeWhatsAppNumber(whatsappNumber);

  const categories = useMemo(() => {
    const productCategories = new Set(
      [...(data?.available ?? []), ...(data?.coming ?? [])]
        .map((product) => product.category)
        .filter(Boolean),
    );

    const typeCategories = (data?.categories ?? []).filter(
      (item) => item && item !== 'Conjunto',
    );
    const base =
      typeCategories.length > 0 ? typeCategories : [...productCategories];

    const extras = [...productCategories]
      .filter((item) => item !== 'Conjunto' && !base.includes(item))
      .sort((a, b) => a.localeCompare(b, 'es'));

    return [...base, ...extras];
  }, [data]);

  const categoryCounts = useMemo(() => {
    const result = {};

    [...(data?.available ?? []), ...(data?.coming ?? [])].forEach((product) => {
      if (!product.category || product.category === 'Conjunto') return;
      result[product.category] = (result[product.category] ?? 0) + 1;
    });

    return result;
  }, [data]);

  const filterProduct = (product) => {
    if (product.category === 'Conjunto') return false;

    const term = search.trim().toLowerCase();
    const matchesTerm =
      !term ||
      product.description.toLowerCase().includes(term) ||
      product.category.toLowerCase().includes(term);
    const matchesCategory = !category || product.category === category;
    return matchesTerm && matchesCategory;
  };

  const sortProducts = (list) => {
    if (sortBy !== 'price-asc') return list;

    return [...list].sort(
      (a, b) => (Number(a.price) || 0) - (Number(b.price) || 0),
    );
  };

  const filteredAvailable = (data?.available ?? []).filter(filterProduct);
  const filteredComing = (data?.coming ?? []).filter(filterProduct);
  const availableUnits = filteredAvailable.length;
  const comingUnits = filteredComing.length;
  const available = sortProducts(groupStorefrontProducts(filteredAvailable));
  const coming = sortProducts(groupStorefrontProducts(filteredComing));
  const hasFilters = Boolean(search.trim() || category);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/tienda-online" className="flex min-w-0 items-center gap-3">
            <img
              src="/pm.png"
              alt={APP_NAME}
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{APP_NAME}</span>
              <span className="block truncate text-[11px] text-ink-faint">
                Tienda en linea para Niquero, Media Luna y Pilón
              </span>
            </span>
          </a>

          {waDigits ? (
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface-raised px-3 py-2 text-xs font-medium text-ink-soft transition hover:text-ink"
            >
              <TbBrandWhatsapp size={16} aria-hidden="true" /> WhatsApp
            </a>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section className="relative overflow-hidden rounded-2xl border border-line bg-surface">
          <div
            aria-hidden="true"
            className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-600/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-price/10 blur-3xl"
          />

          <div className="relative flex flex-wrap items-center gap-2 px-3 py-4 sm:px-4">
            <Badge variant="brand">
              <TbWorld size={20} aria-hidden="true" /> {APP_NAME} · Tienda online
            </Badge>

            <div
              className="flex items-center rounded-xl border border-line bg-surface-raised px-2.5 py-1.5"
              title="Entrega por mensajería"
            >
              <span className="whitespace-nowrap text-[11px] font-medium text-ink-soft">
                Niquero · Media Luna · Pilón
              </span>
            </div>

            <p className="whitespace-nowrap text-[11px] text-ink-faint">
              Atención directa <span className="text-ink-faint/60">·</span> Precios en pesos
            </p>

            <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
              <div className="min-w-[8rem] max-w-[13rem] flex-1">
                <Input
                  icon={TbSearch}
                  iconSize={18}
                  placeholder="Buscar producto"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Buscar productos en la tienda"
                />
              </div>
              <div className="w-32 shrink-0">
                <Select
                  aria-label="Ordenar productos"
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                />
              </div>
              <p className="hidden whitespace-nowrap text-[11px] text-ink-muted xl:block">
                {formatNumber(availableUnits + comingUnits)} productos
              </p>
              {category ? (
                <button
                  type="button"
                  onClick={() => setCategory('')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-0.5 text-[11px] font-medium text-brand-200 ring-1 ring-inset ring-brand-500/30 transition hover:bg-brand-500/25"
                  aria-label={`Quitar filtro de categoría ${category}`}
                >
                  <CategoryIcon category={category} size={18} />
                  {category}
                  <TbX size={18} aria-hidden="true" />
                </button>
              ) : null}
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-brand-300 transition hover:text-brand-200"
                >
                  <TbFilterOff size={21} aria-hidden="true" /> Limpiar
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {storefrontQuery.isLoading ? (
          <StoreSkeleton />
        ) : storefrontQuery.isError ? (
          <Card className="px-6 py-12 text-center">
            <TbPackage size={48} className="mx-auto text-ink-faint" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-ink">No se pudo cargar la tienda</p>
            <p className="mt-1 text-xs text-ink-muted">
              {storefrontQuery.error?.message || 'Inténtalo de nuevo en unos segundos.'}
            </p>
            <Button className="mt-4" variant="secondary" onClick={storefrontQuery.refetch}>
              Reintentar
            </Button>
          </Card>
        ) : (
          <>
            {!waDigits ? (
              <div className="rounded-xl border border-price/25 bg-price/10 px-4 py-3 text-xs text-price">
                La compra por WhatsApp estará disponible muy pronto.
              </div>
            ) : null}

            <StoreSection
              id="disponibles"
              title="Disponibles ahora"
              description="Artículos en tienda listos para comprar."
              tone="success"
              products={available}
              whatsappNumber={whatsappNumber}
              transferPercent={transferPercent}
              visible={visibleAvailable}
              totalCount={availableUnits}
              onShowMore={() => setVisibleAvailable((current) => current + INITIAL_VISIBLE)}
              onWatchVideo={setVideoProduct}
              onViewImage={setImageProduct}
              emptyText={
                hasFilters
                  ? 'No hay productos disponibles con este filtro.'
                  : 'No hay productos disponibles en este momento.'
              }
            />

            <StoreSection
              title="Próximamente"
              description="Productos comprados que estarán a la venta cuando lleguen."
              tone="warning"
              products={coming}
              whatsappNumber={whatsappNumber}
              transferPercent={transferPercent}
              visible={visibleComing}
              totalCount={comingUnits}
              onShowMore={() => setVisibleComing((current) => current + INITIAL_VISIBLE)}
              onWatchVideo={setVideoProduct}
              onViewImage={setImageProduct}
              emptyText={
                hasFilters
                  ? 'No hay próximos lanzamientos con este filtro.'
                  : 'No hay productos próximos por ahora.'
              }
            />
          </>
        )}
      </main>

      <StoreCategoryFab
        categories={categories}
        value={category}
        onChange={setCategory}
        counts={categoryCounts}
      />

      <StoreVideoModal
        product={videoProduct}
        onClose={() => setVideoProduct(null)}
      />

      <StoreImageModal
        product={imageProduct}
        onClose={() => setImageProduct(null)}
      />

      <footer className="border-t border-line px-4 py-6 text-center text-[11px] text-ink-faint">
        {APP_NAME} · Tienda online
      </footer>
    </div>
  );
}
