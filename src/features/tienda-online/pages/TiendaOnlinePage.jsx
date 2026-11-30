import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TbBrandWhatsapp,
  TbClock,
  TbFilterOff,
  TbHome,
  TbLayoutGrid,
  TbLogout,
  TbPackage,
  TbPlaneDeparture,
  TbSearch,
  TbSettings,
  TbShoppingBag,
  TbTruckDelivery,
  TbUser,
} from 'react-icons/tb';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Card from '@/shared/components/ui/Card';
import CategoryIcon from '@/shared/components/CategoryIcon';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { queryKeys } from '@/shared/api/queryKeys';
import { APP_NAME } from '@/shared/lib/constants';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { logoutRequest } from '@/features/auth/api';
import { useCurrentUser } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store/authStore';
import { isAdminUser } from '@/features/auth/utils';
import StoreProductCard from '../components/StoreProductCard';
import StoreAdminTab from '../components/StoreAdminTab';
import StoreEncargarTab from '../components/StoreEncargarTab';
import StoreOrderModal from '../components/StoreOrderModal';
import StoreProfileTab from '../components/StoreProfileTab';
import StoreVideoModal from '../components/StoreVideoModal';
import { useStorefront } from '../hooks';
import {
  findCategoryResource,
  groupStorefrontProducts,
  normalizeWhatsAppNumber,
  resolveStoreImage,
  storeProductPath,
} from '../api';

const INITIAL_VISIBLE = 12;
const SORT_OPTIONS = [
  { value: 'featured', label: 'Destacados' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
];

const TABS = [
  { value: 'home', label: 'Inicio', icon: TbHome },
  { value: 'available', label: 'Disponible', icon: TbShoppingBag },
  { value: 'coming', label: 'Próximamente', icon: TbClock },
  { value: 'encargar', label: 'Encargar', icon: TbPlaneDeparture },
  { value: 'profile', label: 'Perfil', icon: TbUser },
];

const TAB_COLUMNS = {
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
};

function CategoryRail({ categories, categoryImages, value, onSelect }) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
      <button
        type="button"
        onClick={() => onSelect('')}
        className="flex w-20 shrink-0 flex-col items-center gap-1.5"
      >
        <span
          className={
            value === ''
              ? 'flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-50 text-amber-700 shadow-store-card'
              : 'flex h-16 w-16 items-center justify-center rounded-full border-2 border-store-surface bg-store-soft text-brand-700 shadow-store-card'
          }
        >
          <TbLayoutGrid size={25} aria-hidden="true" />
        </span>
        <span
          className={
            value === ''
              ? 'flex h-[35px] w-full items-center justify-center rounded-lg bg-amber-400 px-2 text-center text-[10px] font-semibold leading-tight text-slate-900'
              : 'flex h-[35px] w-full items-center justify-center rounded-lg border border-store-line bg-store-surface px-2 text-center text-[10px] font-medium leading-tight text-store-ink-soft'
          }
        >
          Todas las categorías
        </span>
      </button>

      {categories.map((category) => {
        const active = category === value;
        const image = resolveStoreImage(categoryImages?.[category]);

        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(active ? '' : category)}
            className="flex w-20 shrink-0 flex-col items-center gap-1.5"
            title={category}
          >
            <span
              className={
                active
                  ? 'h-16 w-16 overflow-hidden rounded-full border-2 border-amber-300 bg-store-soft shadow-store-card'
                  : 'h-16 w-16 overflow-hidden rounded-full border-2 border-store-surface bg-store-soft shadow-store-card'
              }
            >
              {image ? (
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                  <CategoryIcon category={category} size={25} />
                </span>
              )}
            </span>
            <span
              className={
                active
                  ? 'line-clamp-2 w-full rounded-lg bg-amber-400 px-1.5 py-1 text-center text-[10px] font-semibold leading-tight text-slate-900'
                  : 'line-clamp-2 w-full rounded-lg border border-store-line bg-store-surface px-1.5 py-1 text-center text-[10px] font-medium leading-tight text-store-ink-soft'
              }
            >
              {category}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function CategoryChips({ categories, value, onChange, counts = {} }) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      <button
        type="button"
        onClick={() => onChange('')}
        className={
          value === ''
            ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
            : 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-store-line bg-store-surface px-3 py-1.5 text-[11px] font-medium text-store-ink-soft'
        }
      >
        Todas
      </button>
      {categories.map((category) => {
        const active = value === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(active ? '' : category)}
            className={
              active
                ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white'
                : 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-store-line bg-store-surface px-3 py-1.5 text-[11px] font-medium text-store-ink-soft'
            }
          >
            <CategoryIcon category={category} size={15} />
            {category}
            {counts[category] ? (
              <span className={active ? 'text-[10px] text-white/70' : 'text-[10px] text-store-ink-faint'}>
                {formatNumber(counts[category])}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function HomeScreen({
  transferPercent,
  categories,
  categoryImages,
  activeCategory,
  featured,
  waDigits,
  onGoToAvailable,
  onSelectCategory,
  onOpenProduct,
  showRegistration = true,
}) {
  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-yellow-400/70 bg-[#FFD400] p-4 text-slate-900">
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/40 blur-3xl"
        />
        <div className="relative flex items-stretch gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="whitespace-nowrap text-[clamp(13px,3.8vw,18px)] font-semibold leading-tight text-slate-900">
              Compra fácil, recibe en tu puerta
            </h1>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-900">
                <TbTruckDelivery size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">
                  Entrega por mensajería
                </p>
                <p className="text-[11px] text-slate-900/70">
                  Niquero · Media Luna · Pilón
                </p>
              </div>
            </div>

            <div className="mt-2.5 border-t border-slate-900/15 pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-900/60">
                Formas de pago
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-900">
                  CUP
                </span>
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-900">
                  Zelle
                </span>
                {transferPercent > 0 ? (
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                    Transf. {transferPercent}%
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="relative -my-4 -mr-4 w-28 shrink-0 self-stretch sm:w-32">
            <img
              src="/hero-shopping.png"
              alt="Clienta de Primera Mano comprando desde el teléfono"
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        </div>
      </section>

      {categories.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-store-ink">Explora por categoría</h2>
          <CategoryRail
            categories={categories}
            categoryImages={categoryImages}
            value={activeCategory}
            onSelect={(next) => onSelectCategory(next)}
          />
        </section>
      ) : null}

      {featured.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-store-ink">Recomendados</h2>
              <p className="text-[11px] text-store-ink-muted">Una muestra de lo que tenemos</p>
            </div>
            <button
              type="button"
              onClick={onGoToAvailable}
              className="text-[11px] font-semibold text-brand-700"
            >
              Ver todos
            </button>
          </div>

          <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {featured.map((product) => {
              const image = resolveStoreImage(product.image);
              return (
              <Link
                key={product.id}
                to={storeProductPath(product.id)}
                onClick={() => onOpenProduct?.()}
                className="w-36 shrink-0 overflow-hidden rounded-2xl border border-store-line bg-store-surface text-left shadow-store-card transition active:scale-[0.99]"
              >
                <div className="relative aspect-[4/5] bg-store-soft">
                  {image ? (
                    <img
                      src={image}
                      alt={product.description}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-store-ink-faint">
                      <TbPackage size={34} aria-hidden="true" />
                    </span>
                  )}
                  {product.quantity > 1 ? (
                    <span className="absolute right-2 top-2 rounded-full bg-store-surface/90 px-1.5 py-0.5 text-[9px] font-semibold text-store-ink-soft">
                      {formatNumber(product.quantity)}
                    </span>
                  ) : null}
                </div>
                <div className="p-2.5">
                  <p className="line-clamp-1 text-[11px] font-medium text-store-ink">
                    {product.description}
                  </p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-store-price">
                    {formatCup(product.price)}
                  </p>
                </div>
              </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-store-line bg-store-surface p-4">
        <h2 className="text-sm font-semibold text-store-ink">¿Cómo comprar?</h2>
        <ol className="mt-3 space-y-2.5">
          {[
            'Elige el producto que te guste.',
            'Escríbenos por WhatsApp indicando el artículo.',
            'Coordina la entrega por mensajería en tu municipio.',
          ].map((step, index) => (
            <li key={step} className="flex gap-2.5 text-xs text-store-ink-muted">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-semibold text-brand-700">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {waDigits ? (
        <a
          href={`https://wa.me/${waDigits}`}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-store-gain text-sm font-semibold text-white shadow-sm"
        >
          <TbBrandWhatsapp size={22} aria-hidden="true" /> Escríbenos por WhatsApp
        </a>
      ) : null}

      <section className="rounded-2xl border border-store-line bg-store-surface p-4">
        <h2 className="text-sm font-semibold leading-snug text-store-ink">
          Beneficios de registrarse en la aplicación
        </h2>
        <ol className="mt-3 space-y-2.5">
          {[
            'Prioridad para reservar productos nuevos.',
            'Acceso anticipado a ofertas.',
            'Promociones exclusivas.',
            'Cupones especiales de cumpleaños.',
            'Descuentos ocasionales en mensajería.',
          ].map((benefit, index) => (
            <li key={benefit} className="flex gap-2.5 text-xs text-store-ink-muted">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-semibold text-brand-700">
                {index + 1}
              </span>
              <span className="pt-0.5">{benefit}</span>
            </li>
          ))}
        </ol>
      </section>

      {showRegistration ? (
        <Link
          to="/tienda-online/registro"
          className="flex h-11 w-full items-center justify-center rounded-xl bg-brand-700 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 active:scale-[0.99]"
        >
          Registrarme
        </Link>
      ) : null}
    </div>
  );
}

function StoreSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-store-line bg-store-surface"
        >
          <Skeleton light className="aspect-[4/5] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton light className="h-2.5 w-20" />
            <Skeleton light className="h-4 w-full" />
            <Skeleton light className="h-4 w-2/3" />
            <Skeleton light className="mt-3 h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

function resolveGreetingName(user) {
  const fullName = String(user?.clientName || '').trim();
  const fallback = String(user?.username || '')
    .replace(/-[0-9a-f]{4}$/i, '')
    .replace(/[._-]+/g, ' ')
    .trim();
  const source = fullName || fallback;
  const firstName = source.split(/\s+/).filter(Boolean)[0];

  if (!firstName) return 'Cliente';

  return firstName.charAt(0).toUpperCase() + firstName.slice(1);
}

export default function TiendaOnlinePage() {
  const storefrontQuery = useStorefront();
  const token = useAuthStore((state) => state.token);
  const authUser = useAuthStore((state) => state.user);
  useCurrentUser();
  const isLoggedIn = Boolean(token && authUser);
  const isAdmin = isAdminUser(authUser);
  const tabs = useMemo(
    () =>
      isAdmin
        ? [...TABS, { value: 'admin', label: 'Administrar', icon: TbSettings }]
        : TABS,
    [isAdmin],
  );
  const displayName = resolveGreetingName(authUser);
  const avatarUrl = resolveMediaThumbnail(authUser?.userPicture, 'thumbnail');
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = [
    'home',
    'available',
    'coming',
    'encargar',
    'profile',
    'admin',
  ].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'home';
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [visibleAvailable, setVisibleAvailable] = useState(INITIAL_VISIBLE);
  const [visibleComing, setVisibleComing] = useState(INITIAL_VISIBLE);
  const [videoProduct, setVideoProduct] = useState(null);
  const [orderProduct, setOrderProduct] = useState(null);

  useEffect(() => {
    document.title = `Tienda online · ${APP_NAME}`;
    document.documentElement.classList.add('store-light');
    document.body.classList.add('store-light');

    return () => {
      document.documentElement.classList.remove('store-light');
      document.body.classList.remove('store-light');
    };
  }, []);

  // Conserva la posición de lectura al volver desde el detalle de un producto.
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (sessionStorage.getItem('pm-store-return') !== '1') return undefined;

    const saved = Number(sessionStorage.getItem('pm-store-scroll') || 0);
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, saved);
      sessionStorage.removeItem('pm-store-return');
      sessionStorage.removeItem('pm-store-scroll');
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    setVisibleAvailable(INITIAL_VISIBLE);
    setVisibleComing(INITIAL_VISIBLE);
  }, [search, category, sortBy]);

  const data = storefrontQuery.data;
  const whatsappNumber = data?.whatsappNumber ?? '';
  const generalMessage = data?.generalMessage ?? '';
  const transferPercent = Number(data?.transferPercent) || 0;
  const waDigits = normalizeWhatsAppNumber(whatsappNumber);
  const whatsappHref = waDigits ? `https://wa.me/${waDigits}` : null;

  const categories = useMemo(() => {
    const productCategories = new Set(
      [...(data?.available ?? []), ...(data?.coming ?? [])]
        .map((product) => product.category)
        .filter(Boolean),
    );

    const typeCategories = (data?.categories ?? []).filter(
      (item) => item && item !== 'Conjunto',
    );
    const base = typeCategories.length > 0 ? typeCategories : [...productCategories];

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

  const categoryImages = useMemo(() => {
    const all = [...(data?.available ?? []), ...(data?.coming ?? [])];
    const resources = data?.resources ?? [];
    const images = {};

    categories.forEach((category) => {
      const resource = findCategoryResource(category, resources);
      const product = all.find(
        (item) => item.category === category && (item.imageThumb || item.image),
      );
      images[category] =
        resource?.thumb ||
        resource?.url ||
        product?.imageThumb ||
        product?.image ||
        null;
    });

    return images;
  }, [data, categories]);

  useEffect(() => {
    if (authUser?.role && tab === 'admin' && !isAdmin) {
      setTab('home');
      const params = new URLSearchParams(searchParams);
      params.delete('tab');
      setSearchParams(params, { replace: true });
    }
  }, [authUser?.role, tab, isAdmin, searchParams, setSearchParams]);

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

    return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  };

  const filteredAvailable = (data?.available ?? []).filter(filterProduct);
  const availableUnits = filteredAvailable.length;
  const available = sortProducts(groupStorefrontProducts(filteredAvailable));
  const coming = groupStorefrontProducts(data?.coming ?? []);
  const comingUnits = (data?.coming ?? []).length;
  const hasFilters = Boolean(search.trim() || category);

  const featured = useMemo(
    () => groupStorefrontProducts(data?.available ?? []).slice(0, 8),
    [data],
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('');
  };

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleBuy = (product) => {
    if (!isLoggedIn) {
      navigate('/login', {
        state: { from: '/tienda-online?tab=available' },
      });
      return;
    }

    setOrderProduct(product);
  };

  const handleLogout = async () => {    setMenuOpen(false);

    try {
      await logoutRequest();
    } catch {
      // Si el servidor ya no reconoce la sesión, igualmente se limpia localmente.
    }

    clearSession();
    queryClient.removeQueries({ queryKey: queryKeys.auth.me });

    setTab('home');
    const params = new URLSearchParams(searchParams);
    params.delete('tab');
    setSearchParams(params, { replace: true });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  const changeTab = (next) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'home') {
      params.delete('tab');
    } else {
      params.set('tab', next);
    }
    setSearchParams(params, { replace: true });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToAvailable = () => changeTab('available');
  const selectCategoryFromHome = (next) => {
    setCategory(next);
    changeTab('available');
  };

  const rememberScroll = () => {
    sessionStorage.setItem('pm-store-scroll', String(window.scrollY));
  };

  const renderAvailable = () => (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">Disponibles</h1>
          <p className="text-xs text-store-ink-muted">
            {formatNumber(availableUnits)} artículos listos para comprar
          </p>
        </div>
        <Badge variant="success-light">{formatNumber(availableUnits)}</Badge>
      </div>

      <div className="rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
        <Input
          icon={TbSearch}
          iconSize={18}
          variant="light"
          placeholder="Buscar producto"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar productos en la tienda"
        />
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1">
            <Select
              aria-label="Ordenar productos"
              options={SORT_OPTIONS}
              variant="light"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            />
          </div>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-lg border border-store-line bg-store-surface px-3 text-[11px] font-medium text-brand-700"
            >
              <TbFilterOff size={17} aria-hidden="true" /> Limpiar
            </button>
          ) : null}
        </div>
      </div>

      {categories.length > 0 ? (
        <CategoryChips
          categories={categories}
          value={category}
          counts={categoryCounts}
          onChange={setCategory}
        />
      ) : null}

      {available.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          {hasFilters
            ? 'No hay productos disponibles con este filtro.'
            : 'No hay productos disponibles en este momento.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {available.slice(0, visibleAvailable).map((product) => (
              <StoreProductCard
                key={product.id}
                product={product}
                whatsappNumber={whatsappNumber}
                transferPercent={transferPercent}
                onWatchVideo={setVideoProduct}
                onOpenProduct={rememberScroll}
                onBuy={handleBuy}
              />
            ))}
          </div>

          {available.length > visibleAvailable ? (
            <div className="flex justify-center">
              <Button
                variant="secondary-light"
                onClick={() => setVisibleAvailable((current) => current + INITIAL_VISIBLE)}
              >
                Ver más
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  const renderComing = () => (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">Próximamente</h1>
          <p className="text-xs text-store-ink-muted">
            {formatNumber(comingUnits)} productos en camino
          </p>
        </div>
        <Badge variant="warning-light">{formatNumber(comingUnits)}</Badge>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800">
        <TbClock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>Estos productos ya están comprados y estarán disponibles cuando lleguen.</span>
      </div>

      {coming.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          No hay productos próximos por ahora.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {coming.slice(0, visibleComing).map((product) => (
              <StoreProductCard
                key={product.id}
                product={product}
                whatsappNumber={whatsappNumber}
                transferPercent={transferPercent}
                onWatchVideo={setVideoProduct}
                onOpenProduct={rememberScroll}
              />
            ))}
          </div>

          {coming.length > visibleComing ? (
            <div className="flex justify-center">
              <Button
                variant="secondary-light"
                onClick={() => setVisibleComing((current) => current + INITIAL_VISIBLE)}
              >
                Ver más
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-store-bg text-store-ink">
      <header className="sticky top-0 z-30 border-b border-store-line/80 bg-store-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-3 px-4">
          <a href="/tienda-online" className="flex min-w-0 flex-1 items-center gap-2.5">
            <img
              src="/pm.png"
              alt={APP_NAME}
              className="h-10 w-10 shrink-0 rounded-xl object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-store-ink">
                {APP_NAME}
              </span>
              <span className="block text-[9px] leading-[1.2] text-store-ink-faint">
                Tienda en línea
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                aria-label="Escribir por WhatsApp"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-store-line bg-store-soft text-store-gain"
              >
                <TbBrandWhatsapp size={19} aria-hidden="true" />
              </a>
            ) : null}

            {isLoggedIn ? (
              <div ref={menuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMenuOpen((current) => !current)}
                  aria-label="Menú de usuario"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="inline-flex h-9 max-w-[170px] items-center gap-2 rounded-full border border-store-line bg-store-soft pl-3 pr-1"
                >
                  <span className="truncate text-[11px] font-medium text-store-ink-soft">
                    Hola, {displayName}
                  </span>
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={`Foto de ${displayName}`}
                      className="h-7 w-7 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-store-ink-muted">
                      <TbUser size={16} aria-hidden="true" />
                    </span>
                  )}
                </button>

                {menuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-44 animate-scale-in overflow-hidden rounded-xl border border-store-line bg-store-surface p-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        changeTab('profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-store-ink-soft transition hover:bg-store-soft hover:text-store-ink"
                    >
                      <TbUser size={17} aria-hidden="true" /> Perfil
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-store-danger transition hover:bg-rose-50"
                    >
                      <TbLogout size={17} aria-hidden="true" /> Cerrar sesión
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                to="/login"
                state={{ from: '/tienda-online?tab=profile' }}
                aria-label="Iniciar sesión"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-store-line bg-store-soft pl-1 pr-2.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-store-ink-muted">
                  <TbUser size={16} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-medium text-store-ink-muted">
                  Iniciar sesión
                </span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {generalMessage ? (
        <div className="mx-auto w-full max-w-md px-4 pt-2">
          <GeneralMessageBanner message={generalMessage} variant="store" />
        </div>
      ) : null}

      {isLoggedIn ? null : (
        <div className="border-b border-store-line/70 bg-store-surface/70">
          <p className="mx-auto max-w-md px-4 py-2 text-center text-[11px] font-medium text-store-ink-muted">
            Regístrate para obtener beneficios
          </p>
        </div>
      )}

      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-2">
        {storefrontQuery.isLoading ? (
          <StoreSkeleton />
        ) : storefrontQuery.isError ? (
          <Card className="!border-store-line !bg-store-surface px-6 py-12 text-center shadow-store-card">
            <TbPackage size={48} className="mx-auto text-store-ink-faint" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-store-ink">No se pudo cargar la tienda</p>
            <p className="mt-1 text-xs text-store-ink-muted">
              {storefrontQuery.error?.message || 'Inténtalo de nuevo en unos segundos.'}
            </p>
            <Button className="mt-4" variant="secondary-light" onClick={storefrontQuery.refetch}>
              Reintentar
            </Button>
          </Card>
        ) : tab === 'home' ? (
          <HomeScreen
            transferPercent={transferPercent}
            categories={categories}
            categoryImages={categoryImages}
            activeCategory={category}
            featured={featured}
            waDigits={waDigits}
            onGoToAvailable={goToAvailable}
            onSelectCategory={selectCategoryFromHome}
            onOpenProduct={rememberScroll}
            showRegistration={!isLoggedIn}
          />
        ) : tab === 'available' ? (
          renderAvailable()
        ) : tab === 'encargar' ? (
          <StoreEncargarTab
            items={data?.encargar ?? []}
            whatsappNumber={whatsappNumber}
            transferPercent={transferPercent}
          />
        ) : tab === 'profile' ? (
          <StoreProfileTab user={authUser} isLoggedIn={isLoggedIn} />
        ) : tab === 'admin' && isAdmin ? (
          <StoreAdminTab />
        ) : (
          renderComing()
        )}

        {!waDigits ? (
          <div className="mt-4 rounded-xl border border-store-price/25 bg-store-price/10 px-4 py-3 text-xs text-store-price">
            La compra por WhatsApp estará disponible muy pronto.
          </div>
        ) : null}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-store-line bg-store-surface/95 backdrop-blur">
        <div
          className={`mx-auto grid max-w-md ${
            TAB_COLUMNS[tabs.length] ?? 'grid-cols-5'
          } gap-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5`}
        >
          {tabs.map(({ value, label, icon: Icon }) => {
            const active = tab === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => changeTab(value)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition"
              >
                <span
                  className={
                    active
                      ? 'flex h-8 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700'
                      : 'flex h-8 w-12 items-center justify-center rounded-full text-store-ink-faint'
                  }
                >
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span
                  className={
                    active
                      ? 'text-[10px] font-semibold text-brand-700'
                      : 'text-[10px] font-medium text-store-ink-faint'
                  }
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <StoreVideoModal product={videoProduct} onClose={() => setVideoProduct(null)} />
      <StoreOrderModal
        open={Boolean(orderProduct)}
        onClose={() => setOrderProduct(null)}
        product={orderProduct}
        user={authUser}
        deliveryTax={Number(data?.localDeliveryTax) || 0}
      />
    </div>
  );
}
