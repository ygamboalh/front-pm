import { useEffect, useMemo, useState } from 'react';
import {
  TbArrowLeft,
  TbBrandWhatsapp,
  TbBuildingBank,
  TbCheck,
  TbClock,
  TbCopy,
  TbDownload,
  TbPackage,
  TbPackages,
  TbPhoto,
  TbShare3,
  TbShieldCheck,
  TbShoppingCart,
  TbTruckDelivery,
  TbWifiOff,
} from 'react-icons/tb';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Modal from '@/shared/components/ui/Modal';
import CategoryIcon from '@/shared/components/CategoryIcon';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { APP_NAME } from '@/shared/lib/constants';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import StoreCardImage from '../components/StoreCardImage';
import StoreProductCard from '../components/StoreProductCard';
import StoreImageModal from '../components/StoreImageModal';
import StoreReserveModal from '../components/StoreReserveModal';
import StoreOfflineBanner from '../components/StoreOfflineBanner';
import { useStorefront } from '../hooks';
import StoreWhatsAppFab from '../components/StoreWhatsAppFab';
import { resolveProductPricing } from '../pricing';
import { useAuthStore } from '@/features/auth/store/authStore';
import { isGestorUser } from '@/features/auth/utils';
import CartModal from '@/features/cart/CartModal';
import CheckoutModal from '@/features/cart/CheckoutModal';
import GestorSaleRequestModal from '@/features/gestor-sales/components/GestorSaleRequestModal';
import { cartUnitCount, useCartStore } from '@/features/cart/store';
import { useGestorSaleSettings } from '@/features/gestor-sales/hooks';
import { downloadStoreImage } from '@/shared/lib/downloadImage';
import {
  buildProductWhatsAppMessage,
  groupStorefrontProducts,
  normalizeWhatsAppNumber,
  resolveStoreImage,
  storefrontGroupKey,
  storeShareUrl,
} from '../api';

const DELIVERY_PLACES = 'Niquero · Media Luna · Pilón';

const BUY_STEPS = [
  'Selecciona el producto.',
  'Revisa bien todos los detalles.',
  'Pide que lo envíen a tu casa.',
  'Chequea el estado de tu pedido en tu perfil.',
  'Si existe algún problema, escríbenos por WhatsApp.',
];

const HIGHLIGHTS = [
  { icon: TbShieldCheck, label: 'Calidad verificada' },
  { icon: TbTruckDelivery, label: 'Entrega por mensajería' },
  { icon: TbCheck, label: 'Compra sin riesgo' },
];

/**
 * Datos de referencia para completar la ficha del producto. La tienda aún no
 * guarda estas especificaciones en Strapi; se muestran como sugerencia y se
 * confirman por WhatsApp al concretar la compra.
 */
function suggestedSpecs(product) {
  const category = product.category || '';
  const specs = [];

  if (/zapato|calzado|tenis/i.test(category)) {
    specs.push({ label: 'Descripción', value: product.description || '—' });
    specs.push({ label: 'Material', value: product.material || 'Genérico' });
  } else if (/cartera|bolso/i.test(category)) {
    specs.push({
      label: 'Material',
      value: product.material || 'Genérico',
    });
    specs.push({ label: 'Compartimentos', value: 'Varios bolsillos interiores' });
    specs.push({ label: 'Medidas', value: 'Consultar por WhatsApp' });
  } else if (/reloj/i.test(category)) {
    specs.push({ label: 'Pantalla', value: 'Digital a color' });
    specs.push({ label: 'Conectividad', value: 'Bluetooth' });
    specs.push({ label: 'Batería', value: 'Recargable por USB' });
  } else if (/audífono|bocina|amplificador/i.test(category)) {
    specs.push({ label: 'Conectividad', value: 'Bluetooth / cable' });
    specs.push({ label: 'Batería', value: 'Recargable' });
    specs.push({ label: 'Uso', value: 'Interior y exterior' });
  } else if (/ventilador/i.test(category)) {
    specs.push({ label: 'Alimentación', value: 'Recargable por USB' });
    specs.push({ label: 'Velocidades', value: 'Varias intensidades' });
    specs.push({ label: 'Uso', value: 'Portátil' });
  } else if (/batería/i.test(category)) {
    specs.push({ label: 'Tipo', value: 'Recargable' });
    specs.push({ label: 'Compatibilidad', value: 'Consultar por WhatsApp' });
  } else if (/belleza/i.test(category)) {
    specs.push({ label: 'Uso', value: 'Personal' });
    specs.push({ label: 'Presentación', value: 'Unidad' });
  }

  specs.push({ label: 'Estado', value: product.condition || 'Nuevo' });
  specs.push({ label: 'Garantía', value: '3 días por defectos de fábrica' });
  specs.push({ label: 'Procedencia', value: 'Importado' });

  return specs;
}

function DetailHeader({ whatsappHref, onShare, onBack, onOpenCart, cartUnits = 0 }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-900/10 bg-[#FFD400] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-900/10 bg-white/85 pl-2 pr-3 text-[11px] font-semibold text-store-ink transition hover:bg-white"
        >
          <TbArrowLeft size={18} aria-hidden="true" /> Atrás
        </button>

        <p className="min-w-0 truncate text-sm font-semibold text-store-ink">
          Detalles del producto
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenCart ? (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={
                cartUnits > 0
                  ? `Abrir carrito (${cartUnits} artículos)`
                  : 'Abrir carrito'
              }
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 text-store-ink transition hover:bg-white"
            >
              <TbShoppingCart size={19} aria-hidden="true" />
              {cartUnits > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-semibold leading-none text-white">
                  {formatNumber(cartUnits)}
                </span>
              ) : null}
            </button>
          ) : null}

          {onShare ? (
            <button
              type="button"
              onClick={onShare}
              aria-label="Compartir producto"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 text-store-ink transition hover:bg-white"
            >
              <TbShare3 size={19} aria-hidden="true" />
            </button>
          ) : null}

          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label="Escribir por WhatsApp"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 bg-white/85 text-store-gain transition hover:bg-white"
            >
              <TbBrandWhatsapp size={19} aria-hidden="true" />
            </a>
          ) : !onShare && !onOpenCart ? (
            <span className="h-9 w-9 shrink-0" aria-hidden="true" />
          ) : null}
        </div>
      </div>
    </header>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton light className="aspect-[4/5] w-full rounded-3xl" />
      <div className="rounded-3xl border border-store-line bg-store-surface p-4">
        <Skeleton light className="h-3 w-24" />
        <Skeleton light className="mt-3 h-5 w-full" />
        <Skeleton light className="mt-2 h-5 w-2/3" />
        <Skeleton light className="mt-4 h-16 w-full rounded-2xl" />
        <Skeleton light className="mt-3 h-11 w-full rounded-xl" />
      </div>
      <Skeleton light className="h-40 w-full rounded-2xl" />
    </div>
  );
}

function SectionCard({ title, children, action }) {
  return (
    <section className="rounded-2xl border border-store-line bg-store-surface p-4 shadow-store-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-store-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function StoreProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const storefrontQuery = useStorefront();
  const {
    isOffline,
    isStale,
    isFetching,
    isUsingCache,
    lastUpdated,
    refetch: refetchStorefront,
  } = storefrontQuery;
  const token = useAuthStore((state) => state.token);
  const authUser = useAuthStore((state) => state.user);
  const isLoggedIn = Boolean(token && authUser);
  const isGestor = isGestorUser(authUser);
  const gestorSettingsQuery = useGestorSaleSettings(isGestor);
  const commissionPercent =
    Number(gestorSettingsQuery.data?.commissionPercent) || 5;
  const [gestorRequestProduct, setGestorRequestProduct] = useState(null);
  const [imageOpen, setImageOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserveProduct, setReserveProduct] = useState(null);
  const [reserveCreated, setReserveCreated] = useState(false);
  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addItem);
  const syncCart = useCartStore((state) => state.syncItems);

  useEffect(() => {
    document.documentElement.classList.add('store-light');
    document.body.classList.add('store-light');

    return () => {
      document.documentElement.classList.remove('store-light');
      document.body.classList.remove('store-light');
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productId]);

  useEffect(() => {
    if (!isOffline) return;
    setCartOpen(false);
    setCheckoutOpen(false);
    setReserveOpen(false);
    setReserveProduct(null);
  }, [isOffline]);

  const data = storefrontQuery.data;
  const whatsappNumber = data?.whatsappNumber ?? '';
  const whatsappDigits = normalizeWhatsAppNumber(whatsappNumber);
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits}` : null;
  const transferPercent = Number(data?.transferPercent) || 0;
  const deliveryPrices = [
    { label: 'Local', value: Number(data?.localDeliveryTax) || 0 },
    { label: 'Local alejado', value: Number(data?.localFarDeliveryTax) || 0 },
    { label: 'Fuera del municipio', value: Number(data?.farDeliveryTax) || 0 },
  ];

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

  const products = useMemo(
    () =>
      groupStorefrontProducts([
        ...(data?.available ?? []),
        ...(data?.coming ?? []),
      ]),
    [data],
  );

  const availableProducts = useMemo(
    () => groupStorefrontProducts(data?.available ?? []),
    [data],
  );

  const cartQtyByKey = useMemo(
    () => new Map(cartItems.map((item) => [item.key, item.quantity])),
    [cartItems],
  );
  const cartUnits = cartUnitCount(cartItems);

  const product =
    products.find(
      (item) =>
        item.id === productId || item.unitIds?.includes(productId),
    ) || reserveProduct;

  const shareUrl = product?.publicCode
    ? storeShareUrl(product.publicCode)
    : null;

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  };

  const shareNative = async () => {
    if (!shareUrl || !product) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.description,
          text: `Mira este producto en ${APP_NAME}`,
          url: shareUrl,
        });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    await copyShareUrl();
  };

  const handleShare = async () => {
    if (!shareUrl || !product) return;
    if (isGestor) {
      setShareOpen(true);
      return;
    }
    await shareNative();
  };

  const shareWhatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Mira este producto en ${APP_NAME}: ${
          product?.description || 'Producto'
        } — ${shareUrl}`,
      )}`
    : '';
  const coming = product?.status === 'coming';
  const stockCount = coming
    ? Number(product?.quantity) || 0
    : Number(product?.availableQuantity ?? product?.quantity ?? 0);
  const outOfStock = !coming && stockCount <= 0;

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (item) =>
          item.id !== product.id &&
          item.status === 'available' &&
          item.category === product.category,
      )
      .slice(0, 4);
  }, [products, product]);

  useEffect(() => {
    if (product) {
      document.title = `${product.description} · ${APP_NAME}`;
    }
  }, [product]);

  const goBack = () => {
    const index = window.history.state?.idx;
    if (typeof index === 'number' && index > 0) {
      sessionStorage.setItem('pm-store-return', '1');
      navigate(-1);
    } else {
      navigate('/tienda-online', { replace: true });
    }
  };

  if (storefrontQuery.isLoading) {
    return (
      <div className="min-h-screen bg-store-bg text-store-ink">
        <DetailHeader whatsappHref={null} onBack={goBack} />
        <main className="mx-auto w-full max-w-md px-4 pb-28 pt-4">
          <GeneralMessageBanner
            message={data?.generalMessage}
            variant="store"
            className="mb-3"
          />
          <DetailSkeleton />
        </main>
      </div>
    );
  }

  if (!data && storefrontQuery.isError) {
    return (
      <div className="min-h-screen bg-store-bg text-store-ink">
        <DetailHeader whatsappHref={null} onBack={goBack} />
        <main className="mx-auto w-full max-w-md px-4 pb-28 pt-4">
          <div className="rounded-3xl border border-store-line bg-store-surface px-6 py-12 text-center shadow-store-card">
            <TbWifiOff
              size={48}
              className="mx-auto text-store-ink-faint"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-store-ink">
              {isOffline ? 'Sin conexión' : 'No se pudo cargar el producto'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-store-ink-muted">
              {isOffline
                ? 'Conéctate a internet para descargar el catálogo de productos. Después podrás verlo sin conexión.'
                : 'Inténtalo de nuevo en unos segundos.'}
            </p>
            {!isOffline ? (
              <button
                type="button"
                onClick={refetchStorefront}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-brand-700 px-4 text-xs font-semibold text-white"
              >
                Reintentar
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => navigate('/tienda-online')}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-xl border border-store-line bg-store-surface px-4 text-xs font-semibold text-store-ink-soft"
            >
              Volver a la tienda
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-store-bg text-store-ink">
        <DetailHeader whatsappHref={isOffline ? null : whatsappHref} onBack={goBack} />
        <main className="mx-auto w-full max-w-md px-4 pb-28 pt-4">
          <GeneralMessageBanner
            message={data?.generalMessage}
            variant="store"
            className="mb-3"
          />
          {isOffline || isStale ? (
            <StoreOfflineBanner
              offline={isOffline}
              stale={isStale}
              lastUpdated={lastUpdated}
              refreshing={isFetching}
              onRetry={refetchStorefront}
              className="mb-3"
            />
          ) : null}
          <div className="rounded-3xl border border-store-line bg-store-surface px-6 py-12 text-center shadow-store-card">
            <TbPackage size={48} className="mx-auto text-store-ink-faint" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-store-ink">
              Producto no encontrado
            </p>
            <p className="mt-1 text-xs text-store-ink-muted">
              Puede que ya no esté disponible. Vuelve a la tienda para ver el
              catálogo actualizado.
            </p>
            <button
              type="button"
              onClick={() => navigate('/tienda-online')}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-brand-700 px-4 text-xs font-semibold text-white"
            >
              Volver a la tienda
            </button>
          </div>
        </main>
      </div>
    );
  }

  const image = resolveStoreImage(
    isOffline || isUsingCache
      ? product.image || product.imageThumb
      : product.imageLarge || product.image,
  );
  const pricing = resolveProductPricing(product);
  const estimatedCommission = Math.round(
    ((Number(pricing.finalPrice) || 0) * commissionPercent) / 100,
  );
  const localPrice =
    Number(pricing.localPrice) > 0 ? pricing.localPrice : pricing.finalPrice;
  const whatsappMessage = coming
    ? `Hola, quiero reservar "${product.description}" ($${formatNumber(
        localPrice,
      )}) que está por llegar. ¿Cuándo estará disponible?`
    : buildProductWhatsAppMessage(product);
  const whatsappLink = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappMessage)}`
    : null;

  const specs = suggestedSpecs(product);
  const genericDescription = coming
    ? `${product.description} forma parte de los productos que ya están comprados y llegarán pronto a Primera Mano. Puedes reservarlo desde la app y te avisamos en cuanto esté listo para entregártelo por mensajería en ${DELIVERY_PLACES}.`
    : `${product.description} de la categoría ${product.category}, seleccionado por Primera Mano por su calidad y buen precio. Es un producto nuevo y está disponible para entrega inmediata por mensajería en ${DELIVERY_PLACES}.`;
  const description = product.longDescription?.trim() || genericDescription;

  const openCart = () => {
    if (isOffline) {
      toast.error('Sin conexión: solo puedes ver productos');
      return;
    }

    const { removed } = syncCart(availableProducts);

    if (removed.length > 0) {
      toast.error(
        removed.length === 1
          ? `${removed[0]} ya no está disponible y se quitó del carrito`
          : `${removed.length} productos ya no están disponibles y se quitaron del carrito`,
      );
    }

    setCartOpen(true);
  };

  const handleGestorRequest = (target) => {
    if (isOffline) {
      toast.error('Sin conexión: no puedes enviar solicitudes de venta');
      return;
    }
    setGestorRequestProduct(target || product);
  };

  const handleDownloadImage = async () => {
    if (!image) return;
    const ok = await downloadStoreImage(
      image,
      product?.description || 'producto',
    );
    if (ok) toast.success('Imagen descargada');
    else toast.error('No se pudo descargar la imagen');
  };

  const handleAddToCart = (target = product, { openAfter = false } = {}) => {
    if (isGestor) {
      handleGestorRequest(target);
      return;
    }
    if (isOffline) {
      toast.error('Sin conexión: solo puedes ver productos');
      return;
    }

    const result = addToCart(target);

    if (!result.ok) {
      if (result.reason === 'max') {
        toast('Ya tienes todas las unidades disponibles en el carrito', {
          icon: '🛒',
        });
        return;
      }

      toast.error('No hay más unidades disponibles de este producto');
      return;
    }

    toast.success('Agregado al carrito');

    if (openAfter) {
      openCart();
    }
  };

  const handleCartCheckout = () => {
    if (isOffline) {
      toast.error('Sin conexión: no puedes finalizar compras');
      return;
    }

    setCartOpen(false);

    if (!isLoggedIn) {
      navigate('/login', {
        state: { from: `/tienda-online/producto/${productId}` },
      });
      return;
    }

    setCheckoutOpen(true);
  };

  const handleReserve = () => {
    if (isGestor) {
      handleGestorRequest(product);
      return;
    }
    if (isOffline) {
      toast.error('Sin conexión: solo puedes ver productos');
      return;
    }

    if (!isLoggedIn) {
      navigate('/login', { state: { from: `/tienda-online/producto/${productId}` } });
      return;
    }

    setReserveCreated(false);
    setReserveProduct(product);
    setReserveOpen(true);
  };

  const handleCloseReserve = () => {
    setReserveOpen(false);

    if (reserveCreated) {
      navigate('/tienda-online?tab=coming', { replace: true });
      return;
    }

    setReserveProduct(null);
  };

  return (
    <div className="min-h-screen bg-store-bg text-store-ink">
      <DetailHeader
        whatsappHref={isOffline ? null : whatsappLink || whatsappHref}
        onShare={shareUrl ? handleShare : undefined}
        onBack={goBack}
        onOpenCart={isGestor || isOffline ? undefined : openCart}
        cartUnits={isGestor ? 0 : cartUnits}
      />

      <main className="mx-auto w-full max-w-md px-4 pb-32 pt-3">
        <GeneralMessageBanner
          message={data?.generalMessage}
          variant="store"
          className="mb-3"
        />
        {isOffline || isStale ? (
          <StoreOfflineBanner
            offline={isOffline}
            stale={isStale}
            lastUpdated={lastUpdated}
            refreshing={isFetching}
            onRetry={refetchStorefront}
            className="mb-3"
          />
        ) : null}
        <section className="relative overflow-hidden rounded-3xl border border-store-line bg-store-surface shadow-store-card">
          <div className="relative aspect-[4/5] bg-store-soft">
            {image ? (
              isGestor ? (
                <button
                  type="button"
                  onClick={() => setImageOpen(true)}
                  className="block h-full w-full"
                  aria-label="Ver imagen completa"
                >
                  <StoreCardImage
                    src={image}
                    alt={product.description}
                    loading="eager"
                  />
                </button>
              ) : (
                <StoreCardImage
                  src={image}
                  alt={product.description}
                  loading="eager"
                />
              )
            ) : (
              <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
                <TbPackage size={64} aria-hidden="true" />
              </span>
            )}

            <span className="absolute left-3 top-3 inline-flex rounded-full bg-store-surface/90 p-0.5 shadow-sm backdrop-blur-sm">
              <Badge
                variant={
                  outOfStock
                    ? 'warning-light'
                    : coming
                      ? 'warning-light'
                      : 'success-light'
                }
              >
                {outOfStock
                  ? 'Apartado'
                  : coming
                    ? 'Próximamente'
                    : 'Disponible'}
              </Badge>
            </span>

            {pricing.hasDiscount ? (
              <span className="absolute right-3 top-3 inline-flex items-center rounded-full bg-orange-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
                -{pricing.percent}%
              </span>
            ) : null}

            {stockCount > 1 ? (
              <span
                className={cn(
                  'absolute right-3 inline-flex items-center gap-1 rounded-full bg-store-surface/90 px-2.5 py-1 text-[10px] font-semibold text-store-ink-soft shadow-sm backdrop-blur-sm',
                  pricing.hasDiscount ? 'bottom-3' : 'top-3',
                )}
              >
                <TbPackages size={17} aria-hidden="true" />
                {formatNumber(stockCount)} {coming ? 'en camino' : 'disponibles'}
              </span>
            ) : null}
          </div>
          {isGestor ? (
            <div className="grid grid-cols-3 gap-1.5 border-t border-store-line p-2.5">
              <button
                type="button"
                onClick={() => setImageOpen(true)}
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft"
              >
                <TbPhoto size={15} aria-hidden="true" /> Ver completa
              </button>
              <button
                type="button"
                onClick={handleDownloadImage}
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft"
              >
                <TbDownload size={15} aria-hidden="true" /> Descargar
              </button>
              <button
                type="button"
                onClick={handleShare}
                disabled={!shareUrl}
                className="flex h-9 items-center justify-center gap-1 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft disabled:opacity-50"
              >
                <TbShare3 size={15} aria-hidden="true" /> Compartir
              </button>
            </div>
          ) : null}
        </section>

        <section className="mt-3 rounded-3xl border border-store-line bg-store-surface p-4 shadow-store-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-store-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-store-ink-muted">
              <CategoryIcon category={product.category} size={16} />
              {product.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-store-gain">
              <TbCheck size={15} aria-hidden="true" />
              {coming ? 'En camino' : product.condition || 'Calidad verificada'}
            </span>
          </div>

          <h1 className="mt-2 text-xl font-semibold leading-snug text-store-ink">
            {product.description}
          </h1>

          <div className="mt-3 rounded-2xl bg-store-soft p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-store-ink-faint">
              {coming
                ? 'Precio'
                : pricing.hasDiscount
                  ? 'Precio con rebaja'
                  : 'Precio en la app'}
            </p>
            {coming ? (
              <p className="mt-0.5 text-2xl font-semibold leading-tight text-store-ink">
                Por determinar
              </p>
            ) : (
              <>
                {pricing.hasDiscount ? (
                  <>
                    <p className="mt-0.5 text-[11px] font-medium text-store-ink-faint">
                      Precio{' '}
                      <span className="tabular-nums line-through">
                        {formatCup(pricing.localPrice)}
                      </span>
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                      <p className="text-2xl font-semibold tabular-nums text-orange-700">
                        {formatCup(pricing.finalPrice)}
                      </p>
                      {pricing.finalZelle ? (
                        <p className="text-sm font-semibold tabular-nums text-store-ink-soft">
                          {formatNumber(pricing.finalZelle)}{' '}
                          <span className="text-[11px] font-medium text-store-ink-muted">
                            zelle
                          </span>
                        </p>
                      ) : null}
                    </div>
                    <p className="mt-1.5 inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800">
                      Precio con rebaja · Ahorras{' '}
                      {formatCup(pricing.discountAmount)} ({pricing.percent}%)
                    </p>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-store-ink-faint">
                      Esta rebaja no acumula otros descuentos.
                    </p>
                  </>
                ) : (
                  <>
                    {pricing.savings > 0 ? (
                      <p className="mt-0.5 text-[11px] font-medium text-store-ink-faint">
                        Precio{' '}
                        <span className="tabular-nums line-through">
                          {formatCup(pricing.localPrice)}
                        </span>
                      </p>
                    ) : null}
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                      <p className="text-2xl font-semibold tabular-nums text-store-price">
                        {formatCup(pricing.finalPrice)}
                      </p>
                      {pricing.finalZelle ? (
                        <p className="text-sm font-semibold tabular-nums text-store-ink-soft">
                          {formatNumber(pricing.finalZelle)}{' '}
                          <span className="text-[11px] font-medium text-store-ink-muted">
                            zelle
                          </span>
                        </p>
                      ) : null}
                    </div>
                    {pricing.savings > 0 ? (
                      <p className="mt-1.5 inline-flex items-center rounded-full bg-store-gain/10 px-2 py-0.5 text-[10px] font-semibold text-store-gain">
                        Ahorras {formatCup(pricing.savings)} (
                        {pricing.savingsPercent}%)
                      </p>
                    ) : null}
                  </>
                )}

                {transferPercent > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-store-percent">
                      <TbBuildingBank size={13} aria-hidden="true" />
                      Transferencia {transferPercent}%
                    </span>
                  </div>
                ) : null}
              </>
            )}
          </div>

          {isGestor ? (
            <div className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                Tu comisión estimada ({commissionPercent}%)
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-store-gain">
                {coming && !(Number(pricing.finalPrice) > 0)
                  ? `${commissionPercent}% del precio final`
                  : formatCup(estimatedCommission)}
              </p>
              <p className="text-[10px] leading-snug text-emerald-700/80">
                Sobre el precio de venta, sin envío. El administrador confirma
                el precio final al cerrar la venta.
              </p>
            </div>
          ) : null}

          <div className="mt-3 grid grid-cols-3 gap-2">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-1 rounded-2xl border border-store-line/70 bg-store-surface px-2 py-2.5 text-center"
              >
                <Icon size={18} className="text-brand-700" aria-hidden="true" />
                <span className="text-[10px] font-medium leading-tight text-store-ink-muted">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-3 space-y-3">
          <SectionCard title="Descripción">
            <p className="mt-2 text-xs leading-relaxed text-store-ink-muted">
              {description}
            </p>
            <ul className="mt-3 space-y-1.5">
              {[
                'Producto nuevo y revisado antes de publicarse.',
                'Fotos reales del artículo que recibirás.',
                'Atención personal por WhatsApp en todo el proceso.',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-[11px] text-store-ink-muted"
                >
                  <TbCheck
                    size={14}
                    className="mt-0.5 shrink-0 text-store-gain"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Detalles del producto">
            <dl className="mt-2 divide-y divide-store-line/70">
              {specs.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-4 py-2"
                >
                  <dt className="text-[11px] text-store-ink-muted">{label}</dt>
                  <dd className="max-w-[62%] text-right text-[11px] font-medium text-store-ink">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[10px] leading-relaxed text-store-ink-faint">
              Algunos datos son una guía y se confirman por WhatsApp al momento
              de la compra.
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-store-ink-faint">
              La disponibilidad y el precio pueden cambiar si demoras en hacer el
              pedido.
            </p>
          </SectionCard>

          <SectionCard title="Entrega">
            <div className="mt-2 flex items-start gap-2.5 rounded-2xl bg-store-soft p-3">
              <TbTruckDelivery
                size={20}
                className="mt-0.5 shrink-0 text-brand-700"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-store-ink">
                  Mensajería a tu municipio
                </p>
                <p className="text-[11px] text-store-ink-muted">{DELIVERY_PLACES}</p>
              </div>
            </div>

            <dl className="mt-2 divide-y divide-store-line/70">
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[11px] text-store-ink-muted">Tiempo estimado</dt>
                <dd className="text-[11px] font-medium text-store-ink">A conveniar</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[11px] text-store-ink-muted">Coordinación</dt>
                <dd className="text-[11px] font-medium text-store-ink">
                  Por WhatsApp
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[11px] text-store-ink-muted">Pago</dt>
                <dd className="text-[11px] font-medium text-store-ink">
                  Pesos · Zelle
                  {transferPercent > 0 ? ` · Transferencia ${transferPercent}%` : ''}
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-[11px] text-store-ink-muted">
                  Costo de la mensajería
                </dt>
                {product.freeShipping ? (
                  <dd className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-store-gain ring-1 ring-inset ring-emerald-200">
                    <TbTruckDelivery size={16} aria-hidden="true" />
                    Mensajería gratis
                  </dd>
                ) : (
                  <dd className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {deliveryPrices.map(({ label, value }) => (
                      <div
                        key={label}
                        className="rounded-lg bg-store-soft px-2 py-1.5"
                      >
                        <p className="text-[9px] font-medium uppercase leading-tight tracking-wide text-store-ink-faint">
                          {label}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold tabular-nums text-store-ink">
                          {value > 0 ? formatCup(value) : '—'}
                        </p>
                      </div>
                    ))}
                  </dd>
                )}
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="¿Cómo comprar?">
            <ol className="mt-3 space-y-2.5">
              {BUY_STEPS.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-2.5 text-xs text-store-ink-muted"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-semibold text-brand-700">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>

            {isOffline ? (
              <button
                type="button"
                disabled
                className="mt-3 flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-store-soft text-sm font-semibold text-store-ink-faint"
              >
                <TbWifiOff size={18} aria-hidden="true" />
                Sin conexión
              </button>
            ) : isGestor ? (
              <button
                type="button"
                onClick={() => handleGestorRequest(product)}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-store-gain text-sm font-semibold text-white"
              >
                <TbShoppingCart size={18} aria-hidden="true" />
                Solicitar venta
              </button>
            ) : coming ? (
              <button
                type="button"
                onClick={handleReserve}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-store-gain text-sm font-semibold text-white"
              >
                <TbClock size={18} aria-hidden="true" />
                Reservar ahora
              </button>
            ) : whatsappLink ? (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-store-gain text-sm font-semibold text-white"
              >
                <TbBrandWhatsapp size={18} aria-hidden="true" />
                Consultar por WhatsApp
              </a>
            ) : null}
          </SectionCard>
        </div>

        {related.length > 0 ? (
          <section className="mt-4 space-y-2">
            <h2 className="text-base font-semibold text-store-ink">
              También te puede interesar
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {related.map((item) => (
                <StoreProductCard
                  key={item.id}
                  product={item}
                  transferPercent={transferPercent}
                  cartQuantity={
                    cartQtyByKey.get(storefrontGroupKey(item)) || 0
                  }
                  offline={isOffline}
                  onAddToCart={(target) => handleAddToCart(target)}
                  gestorMode={isGestor}
                />
              ))}
            </div>
          </section>
        ) : null}

        <button
          type="button"
          onClick={goBack}
          className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface text-xs font-medium text-store-ink-soft"
        >
          <TbArrowLeft size={16} aria-hidden="true" /> Volver a la tienda
        </button>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-store-line bg-store-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-store-ink-faint">
              Precio
            </p>
            {coming ? (
              <p className="text-sm font-semibold leading-tight text-store-ink">
                Por determinar
              </p>
            ) : (
              <div className="flex items-baseline gap-1.5">
                {pricing.hasDiscount || pricing.savings > 0 ? (
                  <span className="text-[10px] font-medium tabular-nums text-store-ink-faint line-through">
                    {formatCup(pricing.localPrice)}
                  </span>
                ) : null}
                <p className="text-base font-semibold tabular-nums text-store-price">
                  {formatCup(pricing.finalPrice)}
                </p>
                {pricing.hasDiscount ? (
                  <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-orange-800">
                    -{pricing.percent}%
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {isOffline ? (
            <button
              type="button"
              disabled
              className="flex h-11 flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-store-soft px-4 text-sm font-semibold text-store-ink-faint shadow-sm"
            >
              <TbWifiOff size={18} aria-hidden="true" /> Sin conexión
            </button>
          ) : isGestor ? (
            <button
              type="button"
              onClick={() => handleGestorRequest(product)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-store-gain px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99]"
            >
              <TbShoppingCart size={18} aria-hidden="true" /> Solicitar venta
            </button>
          ) : coming ? (
            <button
              type="button"
              onClick={handleReserve}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-store-gain px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99]"
            >
              <TbClock size={18} aria-hidden="true" /> Reservar ahora
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleAddToCart(product, { openAfter: true })}
              disabled={outOfStock}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-store-soft disabled:text-store-ink-faint"
            >
              {outOfStock ? (
                <>
                  <TbClock size={18} aria-hidden="true" /> Apartado por ahora
                </>
              ) : (
                <>
                  <TbShoppingCart size={18} aria-hidden="true" /> Agregar al
                  carrito
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {!isOffline ? (
        <>
          <StoreWhatsAppFab
            whatsappNumber={whatsappNumber}
            message={whatsappMessage}
            bottom="calc(5.25rem + env(safe-area-inset-bottom))"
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

          <StoreReserveModal
            open={reserveOpen}
            onClose={handleCloseReserve}
            onReserved={() => setReserveCreated(true)}
            product={product}
            user={authUser}
          />
          {isGestor && gestorRequestProduct ? (
            <GestorSaleRequestModal
              open
              product={gestorRequestProduct}
              onClose={() => setGestorRequestProduct(null)}
            />
          ) : null}
          {isGestor && imageOpen && product ? (
            <StoreImageModal
              product={product}
              onClose={() => setImageOpen(false)}
            />
          ) : null}
          {isGestor && shareOpen && product ? (
            <Modal
              open
              onClose={() => setShareOpen(false)}
              title="Compartir producto"
              description={product.description}
              size="sm"
              variant="light"
            >
              <div className="grid grid-cols-1 gap-2">
                <Button variant="secondary-light" onClick={shareNative}>
                  <TbShare3 size={17} aria-hidden="true" /> Compartir
                </Button>
                {shareWhatsappHref ? (
                  <a
                    href={shareWhatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-xs font-semibold text-white"
                  >
                    <TbBrandWhatsapp size={17} aria-hidden="true" /> WhatsApp
                  </a>
                ) : null}
                <Button variant="secondary-light" onClick={copyShareUrl}>
                  <TbCopy size={16} aria-hidden="true" /> Copiar enlace
                </Button>
              </div>
            </Modal>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
