import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TbBell,
  TbBrandWhatsapp,
  TbClock,
  TbDownload,
  TbHome,
  TbLayoutGrid,
  TbLogin,
  TbLogout,
  TbMapPin,
  TbPackage,
  TbSearch,
  TbSettings,
  TbShoppingBag,
  TbShoppingCart,
  TbTag,
  TbTruckDelivery,
  TbUser,
  TbWifiOff,
} from 'react-icons/tb';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Card from '@/shared/components/ui/Card';
import CategoryIcon from '@/shared/components/CategoryIcon';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import Input from '@/shared/components/ui/Input';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { queryKeys } from '@/shared/api/queryKeys';
import { useAppInfo } from '@/shared/hooks/useAppInfo';
import { APP_NAME } from '@/shared/lib/constants';
import { cn } from '@/shared/lib/cn';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { logoutRequest } from '@/features/auth/api';
import { useCurrentUser } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store/authStore';
import {
  isAdminUser,
  isGestorUser,
  isMessengerUser,
} from '@/features/auth/utils';
import { useMyNotifications } from '@/features/notifications/hooks';
import { useMessengerOrders } from '@/features/orders/hooks';
import StoreInstallBanner from '../components/StoreInstallBanner';
import StoreCardImage from '../components/StoreCardImage';
import StoreProductCard from '../components/StoreProductCard';
import StoreAdminTab from '../components/StoreAdminTab';
import StoreGestorTab from '../components/StoreGestorTab';
import StoreMessengerTab from '../components/StoreMessengerTab';
import StoreNotificationsModal from '../components/StoreNotificationsModal';
import StoreOfflineBanner from '../components/StoreOfflineBanner';
import StoreProfileTab from '../components/StoreProfileTab';
import StoreVideoModal from '../components/StoreVideoModal';
import StoreWhatsAppFab from '../components/StoreWhatsAppFab';
import CartModal from '@/features/cart/CartModal';
import CheckoutModal from '@/features/cart/CheckoutModal';
import GestorSaleRequestModal from '@/features/gestor-sales/components/GestorSaleRequestModal';
import { useCartStore } from '@/features/cart/store';
import { useStorefront } from '../hooks';
import { resolveProductPricing } from '../pricing';
import { pickRecommendedProducts } from '../recommendations';
import {
  findCategoryResource,
  groupStorefrontProducts,
  normalizeWhatsAppNumber,
  resolveStoreImage,
  storefrontGroupKey,
  storeProductPath,
} from '../api';

const INITIAL_VISIBLE = 12;

function filterStoreProduct(product, search, category) {
  if (product.category === 'Conjunto') return false;

  const term = search.trim().toLowerCase();
  const matchesTerm =
    !term ||
    product.description.toLowerCase().includes(term) ||
    product.category.toLowerCase().includes(term);
  const matchesCategory = !category || product.category === category;
  return matchesTerm && matchesCategory;
}

function sortByFinalPrice(list) {
  return list
    .map((product, index) => ({
      product,
      index,
      price: resolveProductPricing(product).finalPrice,
    }))
    .sort((left, right) => left.price - right.price || left.index - right.index)
    .map((entry) => entry.product);
}

const TABS = [
  { value: 'home', label: 'Inicio', icon: TbHome },
  { value: 'available', label: 'Disponible', icon: TbShoppingBag },
  { value: 'coming', label: 'Próximamente', icon: TbClock },
];

const TAB_COLUMNS = {
  3: 'grid-cols-3',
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
  discounted = [],
  onGoToAvailable,
  onSelectCategory,
  onOpenProduct,
  onAddToCart,
  cartQtyByKey,
  showRegistration = true,
  offline = false,
  gestorMode = false,
  onGestorRequest,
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

      {!offline ? <StoreInstallBanner /> : null}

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

      {discounted.length > 0 ? (
        <section
          id="rebajas"
          className="scroll-mt-24 space-y-2 rounded-3xl border border-amber-200 bg-store-surface p-3 shadow-store-card"
        >
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-semibold text-store-ink">
                <TbTag size={17} className="text-orange-600" aria-hidden="true" />
                Rebajas
              </h2>
              <p className="text-[11px] text-store-ink-muted">
                Precios rebajados por tiempo limitado
              </p>
            </div>
            <Badge variant="warning-light">
              {formatNumber(discounted.length)}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {discounted.map((product) => (
              <StoreProductCard
                key={product.id}
                product={product}
                transferPercent={transferPercent}
                cartQuantity={
                  cartQtyByKey?.get(storefrontGroupKey(product)) || 0
                }
                offline={offline}
                onOpenProduct={onOpenProduct}
                onAddToCart={onAddToCart}
                gestorMode={gestorMode}
                onGestorRequest={onGestorRequest}
              />
            ))}
          </div>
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
              const pricing = resolveProductPricing(product);
              return (
              <Link
                key={product.id}
                to={storeProductPath(product.id)}
                onClick={(event) => {
                  if (gestorMode) {
                    event.preventDefault();
                    onGestorRequest?.(product);
                    return;
                  }
                  onOpenProduct?.();
                }}
                className={cn(
                  'w-36 shrink-0 overflow-hidden rounded-2xl border text-left shadow-store-card transition active:scale-[0.99]',
                  pricing.hasDiscount
                    ? 'border-amber-200 bg-amber-50/80'
                    : 'border-store-line bg-store-surface',
                )}
              >
                <div className="relative aspect-[4/5] bg-store-soft">
                  {image ? (
                    <StoreCardImage
                      src={image}
                      alt={product.description}
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-store-ink-faint">
                      <TbPackage size={34} aria-hidden="true" />
                    </span>
                  )}
                  {pricing.hasDiscount ? (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-orange-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                      -{pricing.percent}%
                    </span>
                  ) : null}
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
                  {product.freeShipping ? (
                    <p className="mt-1 inline-flex w-fit items-center gap-1 rounded bg-emerald-50 px-1 py-0.5 text-[9px] font-bold leading-none text-store-gain ring-1 ring-inset ring-emerald-200">
                      <TbTruckDelivery size={11} aria-hidden="true" /> Mensajería gratis
                    </p>
                  ) : (
                    <p className="mt-1 inline-flex w-fit items-center gap-1 rounded bg-orange-100 px-1 py-0.5 text-[9px] font-bold leading-none text-orange-700 ring-1 ring-inset ring-orange-300">
                      <TbTruckDelivery size={11} aria-hidden="true" /> Mensajería
                    </p>
                  )}
                  <p className="mt-1 text-[9px] font-medium uppercase tracking-wide text-store-ink-faint">
                    Precio
                  </p>
                  <span
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      pricing.hasDiscount ? 'text-orange-700' : 'text-store-price',
                    )}
                  >
                    {formatCup(pricing.localPrice)}
                  </span>
                  {pricing.hasDiscount ? (
                    <p className="mt-0.5 text-[9px] font-semibold leading-tight text-orange-700">
                      Ahorras {formatCup(pricing.discountAmount)} ({pricing.percent}%)
                    </p>
                  ) : null}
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
            'Selecciona el producto.',
            'Revisa bien todos los detalles.',
            'Pide que lo envíen a tu casa.',
            'Chequea el estado de tu pedido en tu perfil.',
            'Si existe algún problema, escríbenos por WhatsApp.',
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

      <section className="rounded-2xl border border-store-line bg-store-surface p-4">
        <h2 className="text-sm font-semibold leading-snug text-store-ink">
          Beneficios de registrarse en la aplicación
        </h2>
        <ol className="mt-3 space-y-2.5">
          {[
            'Prioridad para reservar productos nuevos.',
            'Acceso anticipado a ofertas.',
            'Promociones exclusivas.',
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

      {showRegistration && !offline ? (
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
  const {
    isOffline,
    isStale,
    isFetching,
    lastUpdated,
    refetch: refetchStorefront,
  } = storefrontQuery;
  const token = useAuthStore((state) => state.token);
  const authUser = useAuthStore((state) => state.user);
  useCurrentUser();
  const isLoggedIn = Boolean(token && authUser);
  const isAdmin = isAdminUser(authUser);
  const isMessenger = isMessengerUser(authUser);
  const isGestor = isGestorUser(authUser);
  const messengerOrdersQuery = useMessengerOrders(isMessenger);
  const messengerNewCount = Number(messengerOrdersQuery.data?.newCount) || 0;
  const tabs = useMemo(() => {
    if (isOffline) return TABS;
    const next = [...TABS];
    if (isAdmin && !isMessenger && !isGestor) {
      next.push({ value: 'admin', label: 'Administrar', icon: TbSettings });
    }
    if (isMessenger) {
      next.push({
        value: 'pedidos',
        label: 'Pedidos',
        icon: TbTruckDelivery,
        badge: messengerNewCount,
      });
    }
    if (isGestor) {
      next.push({
        value: 'gestor',
        label: 'Mi gestoría',
        icon: TbTag,
      });
    }
    return next;
  }, [isAdmin, isGestor, isMessenger, isOffline, messengerNewCount]);
  const displayName = resolveGreetingName(authUser);
  const avatarUrl = resolveMediaThumbnail(authUser?.userPicture, 'thumbnail');
  const appInfo = useAppInfo();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const menuRef = useRef(null);
  const notificationsQuery = useMyNotifications(isLoggedIn);
  const unreadNotifications = notificationsQuery.data?.unreadCount ?? 0;
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const initialTab = [
    'home',
    'available',
    'coming',
    'profile',
    'admin',
    'pedidos',
    'gestor',
  ].includes(requestedTab)
    ? requestedTab
    : isMessenger
      ? 'pedidos'
      : isGestor
        ? 'gestor'
        : 'home';
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [visibleAvailable, setVisibleAvailable] = useState(INITIAL_VISIBLE);
  const [visibleComing, setVisibleComing] = useState(INITIAL_VISIBLE);
  const [videoProduct, setVideoProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [gestorRequestProduct, setGestorRequestProduct] = useState(null);

  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addItem);
  const syncCart = useCartStore((state) => state.syncItems);

  useEffect(() => {
    if (!isOffline) return;
    setMenuOpen(false);
    setCartOpen(false);
    setCheckoutOpen(false);
    setNotificationsOpen(false);
    setVideoProduct(null);
  }, [isOffline]);

  useEffect(() => {
    if (
      !isOffline ||
      (tab !== 'admin' &&
        tab !== 'profile' &&
        tab !== 'pedidos' &&
        tab !== 'gestor')
    ) {
      return;
    }

    setTab('home');
    const params = new URLSearchParams(searchParams);
    params.delete('tab');
    params.delete('item');
    setSearchParams(params, { replace: true });
  }, [isOffline, tab, searchParams, setSearchParams]);

  useEffect(() => {
    if (
      !requestedTab ||
      ![
        'home',
        'available',
        'coming',
        'profile',
        'admin',
        'pedidos',
        'gestor',
      ].includes(requestedTab)
    ) {
      return;
    }
    if (requestedTab === tab) return;
    if (requestedTab === 'admin' && !isAdmin) return;
    if (requestedTab === 'pedidos' && (!isMessenger || isOffline)) return;
    if (requestedTab === 'gestor' && (!isGestor || isOffline)) return;
    if (
      requestedTab === 'profile' &&
      (isOffline || isMessenger || isGestor)
    ) {
      return;
    }
    setTab(requestedTab);
  }, [
    requestedTab,
    tab,
    isAdmin,
    isGestor,
    isMessenger,
    isOffline,
  ]);

  useEffect(() => {
    if (tab === 'profile' && (isMessenger || isGestor) && !isOffline) {
      const nextTab = isGestor ? 'gestor' : 'pedidos';
      setTab(nextTab);
      const params = new URLSearchParams(searchParams);
      params.set('tab', nextTab);
      params.delete('item');
      setSearchParams(params, { replace: true });
    }
  }, [
    tab,
    isGestor,
    isMessenger,
    isOffline,
    searchParams,
    setSearchParams,
  ]);

  useEffect(() => {
    if (tab === 'pedidos' && (!isMessenger || isOffline)) {
      setTab('home');
      const params = new URLSearchParams(searchParams);
      params.delete('tab');
      params.delete('item');
      setSearchParams(params, { replace: true });
    }
  }, [tab, isMessenger, isOffline, searchParams, setSearchParams]);

  useEffect(() => {
    if (tab === 'gestor' && (!isGestor || isOffline)) {
      setTab('home');
      const params = new URLSearchParams(searchParams);
      params.delete('tab');
      params.delete('item');
      setSearchParams(params, { replace: true });
    }
  }, [tab, isGestor, isOffline, searchParams, setSearchParams]);

  useEffect(() => {
    window.__PM_STORE_BOOT__ = false;
    document.documentElement.classList.remove('pm-store-boot');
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
  }, [search, category]);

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

  const availableCategoryCounts = useMemo(() => {
    const result = {};

    (data?.available ?? []).forEach((product) => {
      if (!product.category || product.category === 'Conjunto') return;
      result[product.category] = (result[product.category] ?? 0) + 1;
    });

    return result;
  }, [data]);

  const comingCategoryCounts = useMemo(() => {
    const result = {};

    (data?.coming ?? []).forEach((product) => {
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

  const filteredAvailable = useMemo(
    () =>
      (data?.available ?? []).filter((product) =>
        filterStoreProduct(product, search, category),
      ),
    [data, search, category],
  );
  const availableUnits = filteredAvailable.length;
  const available = useMemo(() => {
    const grouped = groupStorefrontProducts(filteredAvailable);
    return category ? sortByFinalPrice(grouped) : grouped;
  }, [category, filteredAvailable]);

  const filteredComing = useMemo(
    () =>
      (data?.coming ?? []).filter((product) =>
        filterStoreProduct(product, search, category),
      ),
    [data, search, category],
  );
  const coming = useMemo(
    () => groupStorefrontProducts(filteredComing),
    [filteredComing],
  );
  const comingUnits = filteredComing.length;
  const hasFilters = Boolean(search.trim() || category);

  const featured = useMemo(
    () =>
      pickRecommendedProducts(groupStorefrontProducts(data?.available ?? []), 8),
    [data],
  );

  const allAvailable = useMemo(
    () => groupStorefrontProducts(data?.available ?? []),
    [data],
  );

  const discounted = useMemo(
    () =>
      groupStorefrontProducts(data?.available ?? [])
        .filter(
          (product) =>
            Number(product.discountPercent) > 0 &&
            Number(product.availableQuantity ?? product.quantity ?? 0) > 0,
        )
        .sort(
          (left, right) =>
            Number(right.discountPercent) - Number(left.discountPercent) ||
            Number(left.price) - Number(right.price),
        ),
    [data],
  );

  useEffect(() => {
    if (tab !== 'home' || location.hash !== '#rebajas') return undefined;

    const frame = requestAnimationFrame(() => {
      document
        .getElementById('rebajas')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    return () => cancelAnimationFrame(frame);
  }, [tab, location.hash, discounted.length]);

  const deliveryOptions = useMemo(
    () => [
      {
        value: 'local',
        label: 'Local',
        amount: Number(data?.localDeliveryTax) || 0,
      },
      {
        value: 'localFar',
        label: 'Local alejado',
        amount: Number(data?.localFarDeliveryTax) || 0,
      },
      {
        value: 'far',
        label: 'Fuera del municipio',
        amount: Number(data?.farDeliveryTax) || 0,
      },
    ],
    [data],
  );

  const cartQtyByKey = useMemo(
    () => new Map(cartItems.map((item) => [item.key, item.quantity])),
    [cartItems],
  );
  const cartUnits = cartItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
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

  const handleAddToCart = (product) => {
    if (isOffline) {
      toast.error('Sin conexión: solo puedes ver productos');
      return;
    }

    const result = addToCart(product);

    if (result.ok) return;

    if (result.reason === 'max') {
      toast('Ya tienes todas las unidades disponibles en el carrito', {
        icon: '🛒',
      });
      return;
    }

    toast.error('No hay más unidades disponibles de este producto');
  };

  const openGestorRequest = (product) => {
    if (!isGestor) return;
    if (isOffline) {
      toast.error('Sin conexión: no puedes enviar solicitudes de venta');
      return;
    }
    setGestorRequestProduct(product);
  };

  const openCart = () => {
    if (isOffline) {
      toast.error('Sin conexión: solo puedes ver productos');
      return;
    }

    const { removed } = syncCart(allAvailable);

    if (removed.length > 0) {
      toast.error(
        removed.length === 1
          ? `${removed[0]} ya no está disponible y se quitó del carrito`
          : `${removed.length} productos ya no están disponibles y se quitaron del carrito`,
      );
    }

    setCartOpen(true);
  };

  const handleCartCheckout = () => {
    if (isOffline) {
      toast.error('Sin conexión: no puedes finalizar compras');
      return;
    }

    setCartOpen(false);

    if (!isLoggedIn) {
      navigate('/login', {
        state: { from: '/tienda-online?tab=available' },
      });
      return;
    }

    setCheckoutOpen(true);
  };

  const handleLogout = async () => {    setMenuOpen(false);

    try {
      await logoutRequest();
    } catch {
      // Si el servidor ya no reconoce la sesión, igualmente se limpia localmente.
    }

    clearSession();
    queryClient.removeQueries({ queryKey: queryKeys.auth.me });
    queryClient.removeQueries({ queryKey: queryKeys.clients.history });
    queryClient.removeQueries({ queryKey: queryKeys.orders.mine });
    queryClient.removeQueries({ queryKey: queryKeys.notifications.mine });

    setTab('home');
    const params = new URLSearchParams(searchParams);
    params.delete('tab');
    setSearchParams(params, { replace: true });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  const changeTab = (next) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.delete('item');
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

      <div className="relative w-full">
        <Input
          icon={TbSearch}
          iconSize={18}
          variant="light"
          placeholder="Buscar producto"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar productos en la tienda"
          className={hasFilters ? '!pr-24' : undefined}
        />
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            aria-label="Limpiar búsqueda y filtros"
            className="absolute right-1.5 top-1/2 inline-flex h-9 -translate-y-1/2 items-center rounded-lg px-2.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-500/10"
          >
            Limpiar
          </button>
        ) : null}
      </div>

      {categories.length > 0 ? (
        <CategoryChips
          categories={categories}
          value={category}
          counts={availableCategoryCounts}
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
                transferPercent={transferPercent}
                cartQuantity={cartQtyByKey.get(storefrontGroupKey(product)) || 0}
                offline={isOffline}
                onWatchVideo={isOffline ? undefined : setVideoProduct}
                onOpenProduct={rememberScroll}
                onAddToCart={handleAddToCart}
                gestorMode={isGestor}
                onGestorRequest={openGestorRequest}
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

      {categories.length > 0 ? (
        <CategoryChips
          categories={categories}
          value={category}
          counts={comingCategoryCounts}
          onChange={setCategory}
        />
      ) : null}

      {coming.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          {hasFilters
            ? 'No hay productos comprados con este filtro.'
            : 'No hay productos próximos por ahora.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {coming.slice(0, visibleComing).map((product) => (
              <StoreProductCard
                key={product.id}
                product={product}
                transferPercent={transferPercent}
                offline={isOffline}
                onWatchVideo={isOffline ? undefined : setVideoProduct}
                onOpenProduct={rememberScroll}
                gestorMode={isGestor}
                onGestorRequest={openGestorRequest}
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
      <header className="sticky top-0 z-30 border-b border-slate-900/10 bg-[#FFD400] pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-3 px-4">
          <a href="/tienda-online" className="flex min-w-0 flex-1 items-center gap-2.5">
            <img
              src="/pm.png"
              alt={APP_NAME}
              className="h-10 w-10 shrink-0 rounded-xl object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-store-ink">
                {APP_NAME}
              </span>
              <span className="mt-0.5 flex min-w-0 items-center gap-1 text-[10px] font-medium leading-none text-slate-900/80">
                <TbMapPin size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate" title="Calle 29, Niquero">
                  Calle 29, Niquero
                </span>
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            {!isGestor ? (
              <button
                type="button"
                onClick={openCart}
                disabled={isOffline}
                title={
                  isOffline
                    ? 'Sin conexión: solo puedes ver productos'
                    : 'Abrir carrito'
                }
                aria-label={
                  isOffline
                    ? 'Carrito no disponible sin conexión'
                    : `Abrir carrito (${cartUnits} artículos)`
                }
                className={cn(
                  'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white transition hover:bg-orange-600',
                  isOffline && 'cursor-not-allowed opacity-45 hover:bg-orange-500',
                )}
              >
                <TbShoppingCart size={19} aria-hidden="true" />
                {!isOffline && cartUnits > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-store-ink px-1 text-[9px] font-semibold leading-none text-white">
                    {cartUnits > 99 ? '99+' : cartUnits}
                  </span>
                ) : null}
              </button>
            ) : null}

            {/*{whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                aria-label="Escribir por WhatsApp"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-store-line bg-store-soft text-store-gain"
              >
                <TbBrandWhatsapp size={19} aria-hidden="true" />
              </a>
            ) : null}*/}

            {isLoggedIn && !isOffline ? (
              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label={
                  unreadNotifications > 0
                    ? `Notificaciones (${unreadNotifications} sin leer)`
                    : 'Notificaciones'
                }
                title="Notificaciones"
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 text-store-ink transition hover:bg-white"
              >
                <TbBell size={19} aria-hidden="true" />
                {unreadNotifications > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold leading-none text-white">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                ) : null}
              </button>
            ) : null}

            {!isOffline ? (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                aria-label="Menú de usuario"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title={isLoggedIn ? displayName : 'Menú de usuario'}
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 p-0.5"
              >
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
                  className="absolute right-0 top-full z-50 mt-2 w-52 animate-scale-in overflow-hidden rounded-xl border border-store-line bg-store-surface p-1 shadow-lg"
                >
                  {isLoggedIn ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        changeTab(
                          isMessenger
                            ? 'pedidos'
                            : isGestor
                              ? 'gestor'
                              : 'profile',
                        );
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-store-ink-soft transition hover:bg-store-soft hover:text-store-ink"
                    >
                      {isMessenger ? (
                        <>
                          <TbTruckDelivery size={17} aria-hidden="true" /> Mis
                          pedidos
                        </>
                      ) : isGestor ? (
                        <>
                          <TbTag size={17} aria-hidden="true" /> Mi gestoría
                        </>
                      ) : (
                        <>
                          <TbUser size={17} aria-hidden="true" /> Pedidos y perfil
                        </>
                      )}
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      state={{ from: '/tienda-online?tab=profile' }}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-store-ink transition hover:bg-store-soft"
                    >
                      <TbLogin size={17} aria-hidden="true" /> Iniciar sesión
                    </Link>
                  )}

                  <Link
                    to="/descargar"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-store-ink-soft transition hover:bg-store-soft hover:text-store-ink"
                  >
                    <TbDownload size={17} aria-hidden="true" /> Descargar app
                    {appInfo?.sizeLabel ? (
                      <span className="ml-auto text-[10px] font-normal text-store-ink-faint">
                        {appInfo.sizeLabel}
                      </span>
                    ) : null}
                  </Link>
                  
                  <Link

              to={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label="Escribir por WhatsApp"
              className="flex w-full hover:cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-green-700 transition hover:bg-green-50"
              >
              <TbBrandWhatsapp size={19} aria-hidden="true" /> Contactar
            </Link>
              
                  {isLoggedIn ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-store-danger transition hover:bg-rose-50"
                    >
                      <TbLogout size={17} aria-hidden="true" /> Cerrar sesión
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            ) : null}
          </div>
        </div>
      </header>

      {generalMessage && tab !== 'admin' ? (
        <div className="mx-auto w-full max-w-md px-4 pt-2">
          <GeneralMessageBanner message={generalMessage} variant="store" />
        </div>
      ) : null}

      {isOffline || isStale ? (
        <div className="mx-auto w-full max-w-md px-4 pt-2">
          <StoreOfflineBanner
            offline={isOffline}
            stale={isStale}
            lastUpdated={lastUpdated}
            refreshing={isFetching}
            onRetry={refetchStorefront}
          />
        </div>
      ) : null}

      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-2">
        {storefrontQuery.isLoading ? (
          <StoreSkeleton />
        ) : storefrontQuery.isError ? (
          <Card className="!border-store-line !bg-store-surface px-6 py-12 text-center shadow-store-card">
            <TbWifiOff size={48} className="mx-auto text-store-ink-faint" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-store-ink">
              {isOffline ? 'Sin conexión' : 'No se pudo cargar la tienda'}
            </p>
            <p className="mt-1 text-xs text-store-ink-muted">
              {isOffline
                ? 'Conéctate a internet para descargar el catálogo de productos. Después podrás verlo sin conexión.'
                : 'Inténtalo de nuevo en unos segundos.'}
            </p>
            {!isOffline ? (
              <Button
                className="mt-4"
                variant="secondary-light"
                onClick={refetchStorefront}
              >
                Reintentar
              </Button>
            ) : null}
          </Card>
        ) : tab === 'home' ? (
          <HomeScreen
            transferPercent={transferPercent}
            categories={categories}
            categoryImages={categoryImages}
            activeCategory={category}
            featured={featured}
            discounted={discounted}
            onAddToCart={handleAddToCart}
            cartQtyByKey={cartQtyByKey}
            onGoToAvailable={goToAvailable}
            onSelectCategory={selectCategoryFromHome}
            onOpenProduct={rememberScroll}
            showRegistration={!isLoggedIn}
            offline={isOffline}
            gestorMode={isGestor}
            onGestorRequest={openGestorRequest}
          />
        ) : tab === 'available' ? (
          renderAvailable()
        ) : tab === 'pedidos' && isMessenger && !isOffline ? (
          <StoreMessengerTab />
        ) : tab === 'gestor' && isGestor && !isOffline ? (
          <StoreGestorTab />
        ) : tab === 'profile' && !isOffline ? (
          <StoreProfileTab user={authUser} isLoggedIn={isLoggedIn} />
        ) : tab === 'admin' && isAdmin && !isOffline ? (
          <StoreAdminTab />
        ) : (
          renderComing()
        )}

       
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 bg-[#FFD400]">
        <div
          className={`mx-auto grid max-w-md ${
            TAB_COLUMNS[tabs.length] ?? 'grid-cols-5'
          } gap-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5`}
        >
          {tabs.map(({ value, label, icon: Icon, badge = 0 }) => {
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
                      ? 'relative flex h-8 w-12 items-center justify-center rounded-full bg-white text-store-ink shadow-sm'
                      : 'relative flex h-8 w-12 items-center justify-center rounded-full text-slate-900/65'
                  }
                >
                  <Icon size={22} aria-hidden="true" />
                  {Number(badge) > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[8px] font-bold leading-none text-white ring-2 ring-[#FFD400]">
                      {Number(badge) > 9 ? '9+' : badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={
                    active
                      ? 'text-[10px] font-semibold text-store-ink'
                      : 'text-[10px] font-medium text-slate-900/70'
                  }
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {tab !== 'admin' && !isOffline ? (
        <StoreWhatsAppFab whatsappNumber={whatsappNumber} />
      ) : null}

      <StoreNotificationsModal
        open={notificationsOpen && !isOffline}
        onClose={() => setNotificationsOpen(false)}
      />
      {!isOffline ? (
        <>
          <StoreVideoModal
            product={videoProduct}
            onClose={() => setVideoProduct(null)}
          />
          <CartModal
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            onCheckout={handleCartCheckout}
            user={authUser}
          />
          <CheckoutModal
            open={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
            user={authUser}
            deliveryOptions={deliveryOptions}
          />
          {isGestor && gestorRequestProduct ? (
            <GestorSaleRequestModal
              open
              product={gestorRequestProduct}
              onClose={() => setGestorRequestProduct(null)}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
