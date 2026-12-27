import { useMemo, useRef, useState } from 'react';
import {
  TbCircleCheck,
  TbFilterOff,
  TbPhoto,
  TbSearch,
  TbShoppingCart,
  TbUser,
  TbX,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Modal from '@/shared/components/ui/Modal';
import Select from '@/shared/components/ui/Select';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { cn } from '@/shared/lib/cn';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { marginPercent } from '@/shared/lib/margins';
import { productStatusLabel } from '@/shared/lib/status';
import { isNonCalculatedCategory } from '@/shared/lib/constants';
import { useClients } from '@/features/clientes/hooks';
import { useConfiguration } from '@/features/configuracion/hooks';
import {
  useInfiniteProducts,
  useMarkProductSold,
  useProductTypes,
  useRegisterSaleInCash,
} from '@/features/productos/hooks';
import { computeProductCosts } from '@/features/productos/schema';
import {
  PRODUCT_CATEGORY_OPTIONS,
  toSelectOptions,
} from '@/features/productos/constants';

const DEFAULT_SORT = 'productCreatedAt:desc';
const PAGE_SIZE = 30;

const ORIGIN_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'internet', label: 'Internet' },
  { value: 'local', label: 'Local' },
];

const SORT_OPTIONS = [
  { value: DEFAULT_SORT, label: 'Más recientes' },
  { value: 'productDescription:asc', label: 'Nombre (A-Z)' },
  { value: 'sellPrice:desc', label: 'Precio: mayor primero' },
  { value: 'sellPrice:asc', label: 'Precio: menor primero' },
  { value: 'category:asc', label: 'Categoría (A-Z)' },
];

const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});

function formatMargin(value) {
  return `${percentFormatter.format(Number(value) || 0)}%`;
}

function resolveSaleCost(product, currentUsdPrice) {
  return currentUsdPrice > 0
    ? computeProductCosts(product, currentUsdPrice).totalCost
    : Number(product.totalCost) || 0;
}

function resolveLocalPrice(product) {
  return Number(product.outPrice) || Number(product.sellPrice) || 0;
}

function SaleCard({ product, currentUsdPrice, onSelect }) {
  const image = resolveMediaThumbnail(product.productImage, 'small');
  const sellPrice = Number(product.sellPrice) || 0;
  const localPrice = resolveLocalPrice(product);
  const saleCost = resolveSaleCost(product, currentUsdPrice);
  const saleGain = Math.round(sellPrice - saleCost);
  const margin = marginPercent(saleGain, sellPrice);

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-store-line bg-store-surface text-left shadow-store-card transition active:scale-[0.99]"
    >
      <div className="relative aspect-square bg-store-soft">
        {image ? (
          <img
            src={image}
            alt={product.productDescription}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-store-ink-faint">
            <TbPhoto size={34} aria-hidden="true" />
          </span>
        )}
        <span className="absolute left-2 top-2">
          <Badge variant="success-light">{productStatusLabel(product.deliveredStatus)}</Badge>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <p className="text-[9px] font-medium uppercase tracking-wide text-store-ink-faint">
          {product.category}
        </p>
        <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-store-ink">
          {product.productDescription}
        </p>
        {product.condition ? (
          <p className="truncate text-[9px] font-medium text-store-ink-faint">
            {product.condition}
          </p>
        ) : null}
        <div className="mt-auto space-y-1 pt-1">
          <p className="text-sm font-semibold tabular-nums text-store-price">
            {formatCup(sellPrice)}
          </p>
          <p className="text-[10px] font-semibold leading-tight tabular-nums text-store-ink-soft">
            Precio local {formatCup(localPrice)}
          </p>
          <p className="text-[9px] text-store-ink-muted">
            Costo {formatCup(saleCost)}
          </p>
          <p
            className={cn(
              'text-[10px] font-semibold leading-tight tabular-nums',
              saleGain >= 0 ? 'text-store-gain' : 'text-store-danger',
            )}
          >
            Ganancia {formatCup(saleGain)} · {formatMargin(margin)}
          </p>
          <span className="mt-1 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-brand-700 px-2 text-[10px] font-semibold text-white">
            <TbShoppingCart size={13} aria-hidden="true" /> Vender
          </span>
        </div>
      </div>
    </button>
  );
}

function SaleSheet({ product, currentUsdPrice, onClose, onSold }) {
  const markProductSold = useMarkProductSold();
  const registerSaleInCash = useRegisterSaleInCash();
  const clientsQuery = useClients();
  const priceInputRef = useRef(null);
  const [salePrice, setSalePrice] = useState(String(product.sellPrice ?? 0));
  const [clientValue, setClientValue] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const [priceError, setPriceError] = useState('');
  const [clientError, setClientError] = useState('');

  const saleCost = resolveSaleCost(product, currentUsdPrice);
  const localPrice = resolveLocalPrice(product);
  const priceNumber = Number(salePrice) || 0;
  const saleGain = Math.round(priceNumber - saleCost);
  const margin = marginPercent(saleGain, priceNumber);
  const selling = markProductSold.isPending || registerSaleInCash.isPending;

  const clientOptions = useMemo(
    () =>
      (clientsQuery.data ?? []).map((client) => ({
        id: client.documentId || client.id,
        name:
          client.name ||
          client.clientName ||
          client.username ||
          client.email ||
          'Cliente',
        phone: String(client.phone || client.clientPhoneNumber || '').trim(),
        username: client.username || '',
        email: client.email || '',
      })),
    [clientsQuery.data],
  );

  const matchedClients = useMemo(() => {
    const term = clientValue.trim().toLowerCase();
    if (term.length < 2 || selectedClient) return [];

    const digits = term.replace(/\D/g, '');

    return clientOptions
      .filter((client) => {
        const name = client.name.toLowerCase();
        const username = client.username.toLowerCase();
        const email = client.email.toLowerCase();
        const phoneDigits = client.phone.replace(/\D/g, '');

        return (
          name.includes(term) ||
          username.includes(term) ||
          email.includes(term) ||
          (digits.length >= 2 && phoneDigits.includes(digits))
        );
      })
      .slice(0, 6);
  }, [clientOptions, clientValue, selectedClient]);

  const handleSelectClient = (client) => {
    if (!client.phone) return;
    setClientValue(client.phone);
    setSelectedClient(client);
    setShowClientSuggestions(false);
    setClientError('');
  };

  const handleConfirm = async () => {
    if (priceNumber <= 0) {
      setPriceError('Indica un precio mayor que 0');
      return;
    }

    const client = clientValue.trim();
    if (client && !/^[0-9+\s()-]{6,}$/.test(client)) {
      setClientError(
        'Selecciona un cliente de la lista o escribe un teléfono válido',
      );
      return;
    }

    setPriceError('');
    setClientError('');

    try {
      await markProductSold.mutateAsync({
        documentId: product.documentId,
        current: product,
        soldPrice: priceNumber,
        cost: saleCost,
        soldToClient: client,
      });

      const skipCash = isNonCalculatedCategory(product.category);
      let cashRegistered = true;

      if (!skipCash) {
        try {
          await registerSaleInCash.mutateAsync({
            product,
            soldPrice: priceNumber,
          });
        } catch {
          cashRegistered = false;
        }
      }

      if (skipCash) {
        toast.success('Conjunto vendido. No afecta Caja ni los informes.');
      } else if (cashRegistered) {
        toast.success('Venta registrada');
      } else {
        toast.error(
          'Venta registrada, pero no se pudo actualizar Caja. Regístralo manualmente.',
        );
      }

      onSold(product, priceNumber);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo vender el producto'));
    }
  };

  const image = resolveMediaThumbnail(product.productImage, 'small');

  return (
    <Modal
      open
      onClose={selling ? undefined : onClose}
      title="Vender producto"
      description={product.productDescription}
      size="sm"
      variant="light"
      closeOnBackdrop={!selling}
      initialFocusRef={priceInputRef}
      footer={
        <>
          <Button variant="secondary-light" onClick={onClose} disabled={selling}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} loading={selling}>
            Confirmar venta
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-2xl border border-store-line bg-store-soft p-2.5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-store-surface">
            {image ? (
              <img
                src={image}
                alt={product.productDescription}
                className="h-full w-full object-cover"
              />
            ) : (
              <TbPhoto size={24} className="text-store-ink-faint" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="line-clamp-2 text-xs font-semibold text-store-ink">
              {product.productDescription}
            </p>
            <p className="mt-0.5 text-[10px] text-store-ink-muted">
              {product.category} · Precio {formatCup(product.sellPrice)}
            </p>
            <p className="text-[10px] font-semibold tabular-nums text-store-ink-soft">
              Precio local {formatCup(localPrice)}
            </p>
          </div>
        </div>

        {product.reservedForOrder ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800">
            Este producto está reservado en un pedido. Si lo vendes, se
            sustituirá por otra unidad igual cuando exista; si no quedan, la
            línea del pedido quedará como Agotada y podrás seguir con la
            entrega.
          </p>
        ) : null}

        <Input
          ref={priceInputRef}
          label="Precio de venta ($)"
          variant="light"
          type="number"
          inputMode="numeric"
          step="1"
          min="1"
          tone="price"
          prefix="$"
          error={priceError || undefined}
          value={salePrice}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setSalePrice(event.target.value);
            setPriceError('');
          }}
        />

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-store-soft px-2.5 py-2">
            <p className="text-[9px] uppercase tracking-wide text-store-ink-faint">
              Costo
            </p>
            <p className="mt-0.5 text-xs font-semibold tabular-nums text-store-ink">
              {formatCup(saleCost)}
            </p>
          </div>
          <div className="rounded-xl bg-store-soft px-2.5 py-2">
            <p className="text-[9px] uppercase tracking-wide text-store-ink-faint">
              Ganancia
            </p>
            <p
              className={cn(
                'mt-0.5 text-xs font-semibold tabular-nums',
                saleGain >= 0 ? 'text-store-gain' : 'text-store-danger',
              )}
            >
              {formatCup(saleGain)}
            </p>
          </div>
          <div className="rounded-xl bg-store-soft px-2.5 py-2">
            <p className="text-[9px] uppercase tracking-wide text-store-ink-faint">
              Margen
            </p>
            <p
              className={cn(
                'mt-0.5 text-xs font-semibold tabular-nums',
                saleGain >= 0 ? 'text-store-gain' : 'text-store-danger',
              )}
            >
              {formatMargin(margin)}
            </p>
          </div>
        </div>

        <div>
          <Input
            label="Cliente (opcional)"
            variant="light"
            type="text"
            icon={TbUser}
            iconSize={18}
            autoComplete="off"
            placeholder="Buscar cliente o escribir teléfono"
            hint={
              selectedClient
                ? undefined
                : 'Elige un cliente de la lista o escribe su teléfono.'
            }
            error={clientError || undefined}
            value={clientValue}
            onFocus={() => setShowClientSuggestions(true)}
            onBlur={() => {
              window.setTimeout(() => setShowClientSuggestions(false), 150);
            }}
            onChange={(event) => {
              setClientValue(event.target.value);
              setSelectedClient(null);
              setShowClientSuggestions(true);
              setClientError('');
            }}
          />

          {selectedClient ? (
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[10px] text-emerald-800">
              <span className="min-w-0 truncate font-semibold">
                {selectedClient.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedClient(null);
                  setClientValue('');
                  setShowClientSuggestions(true);
                }}
                className="shrink-0 font-semibold underline"
              >
                Quitar
              </button>
            </div>
          ) : null}

          {showClientSuggestions &&
          !selectedClient &&
          clientValue.trim().length >= 2 ? (
            matchedClients.length > 0 ? (
              <div className="mt-1.5 overflow-hidden rounded-xl border border-store-line bg-store-surface shadow-store-card">
                {matchedClients.map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    disabled={!client.phone}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelectClient(client)}
                    className="flex w-full items-center justify-between gap-2 border-b border-store-line px-3 py-2 text-left transition last:border-b-0 active:bg-store-soft disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-store-ink">
                        {client.name}
                      </span>
                      {client.username && client.username !== client.name ? (
                        <span className="block truncate text-[9px] text-store-ink-faint">
                          {client.username}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-store-ink-muted">
                      {client.phone || 'Sin teléfono'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-[10px] text-store-ink-faint">
                Sin coincidencias. Puedes escribir el teléfono manualmente.
              </p>
            )
          ) : null}
        </div>
      </div>
    </Modal>
  );
}

export default function StoreAdminSell() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [purchaseOrigin, setPurchaseOrigin] = useState('');
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [selected, setSelected] = useState(null);
  const [lastSale, setLastSale] = useState(null);
  const searchRef = useRef(null);
  const term = useDebounce(search, 300);

  const configurationQuery = useConfiguration();
  const typesQuery = useProductTypes();
  const currentUsdPrice = Number(configurationQuery.data?.usdPrice) || 0;

  const filters = useMemo(
    () => ({
      pageSize: PAGE_SIZE,
      search: term,
      status: ['Recibido', 'Disponible'],
      stock: 'stock',
      category,
      purchaseOrigin,
      sort,
    }),
    [term, category, purchaseOrigin, sort],
  );

  const productsQuery = useInfiniteProducts(filters);
  const loading = productsQuery.isLoading;
  const total = productsQuery.data?.pages?.[0]?.meta?.total ?? 0;

  const items = useMemo(() => {
    const seen = new Set();
    const result = [];

    for (const page of productsQuery.data?.pages ?? []) {
      for (const product of page.items ?? []) {
        const key = product.documentId || product.id;
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(product);
      }
    }

    return result;
  }, [productsQuery.data]);

  const categoryOptions = useMemo(() => {
    const types = typesQuery.data ?? [];
    const base = types.length > 0 ? types : PRODUCT_CATEGORY_OPTIONS;
    const legacy = PRODUCT_CATEGORY_OPTIONS.filter((value) => !base.includes(value));
    return toSelectOptions([...base, ...legacy]);
  }, [typesQuery.data]);

  const hasFilters = Boolean(
    search || category || purchaseOrigin || sort !== DEFAULT_SORT,
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setPurchaseOrigin('');
    setSort(DEFAULT_SORT);
  };

  const handleSold = (product, price) => {
    setSelected(null);
    setLastSale({
      description: product.productDescription,
      price,
    });
  };

  const handleSellAnother = () => {
    setLastSale(null);
    searchRef.current?.focus();
  };

  return (
    <div className="space-y-3">
      {lastSale ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] text-emerald-900">
          <div className="flex min-w-0 items-center gap-2">
            <TbCircleCheck size={20} className="shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold">Venta registrada</p>
              <p className="truncate text-[10px] text-emerald-800">
                {lastSale.description} · {formatCup(lastSale.price)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSellAnother}
            className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition active:scale-[0.98]"
          >
            Vender otro
          </button>
        </div>
      ) : null}

      <div className="relative">
        <Input
          ref={searchRef}
          icon={TbSearch}
          iconSize={18}
          variant="light"
          className="pr-10"
          placeholder="Buscar producto para vender"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar producto para vender"
        />
        {search ? (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              searchRef.current?.focus();
            }}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-store-ink-muted transition hover:bg-store-soft hover:text-store-ink"
          >
            <TbX size={17} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {ORIGIN_OPTIONS.map((option) => {
            const active = purchaseOrigin === option.value;
            return (
              <button
                key={option.value || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => setPurchaseOrigin(option.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-[0.98]',
                  active
                    ? 'border-brand-700 bg-brand-700 text-white'
                    : 'border-store-line bg-store-surface text-store-ink-soft',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Select
            variant="light"
            aria-label="Filtrar por categoría"
            placeholder="Todas las categorías"
            options={categoryOptions}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
          <Select
            variant="light"
            aria-label="Ordenar productos"
            options={SORT_OPTIONS}
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-store-ink-muted">
          {loading
            ? 'Cargando productos…'
            : items.length === total
              ? `${formatNumber(total)} productos en tienda`
              : `${formatNumber(items.length)} de ${formatNumber(total)} productos`}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-brand-700 transition hover:bg-store-soft"
          >
            <TbFilterOff size={14} aria-hidden="true" /> Limpiar filtros
          </button>
        ) : null}
      </div>

      {productsQuery.isError ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-8 text-center text-xs text-store-ink-muted">
          <p>No se pudieron cargar los productos.</p>
          <Button
            size="sm"
            variant="secondary-light"
            className="mt-3"
            onClick={() => productsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={`sale-skeleton-${index}`}
              className="overflow-hidden rounded-2xl border border-store-line bg-store-surface"
            >
              <Skeleton light className="aspect-square w-full rounded-none" />
              <div className="space-y-2 p-2.5">
                <Skeleton light className="h-2 w-16" />
                <Skeleton light className="h-3 w-full" />
                <Skeleton light className="h-2.5 w-24" />
                <Skeleton light className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          No hay productos disponibles para vender con este filtro.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {items.map((product) => (
              <SaleCard
                key={product.documentId || product.id}
                product={product}
                currentUsdPrice={currentUsdPrice}
                onSelect={(item) => {
                  setLastSale(null);
                  setSelected(item);
                }}
              />
            ))}
          </div>

          {productsQuery.hasNextPage ? (
            <Button
              variant="secondary-light"
              className="w-full"
              loading={productsQuery.isFetchingNextPage}
              disabled={productsQuery.isFetchingNextPage}
              onClick={() => productsQuery.fetchNextPage()}
            >
              Cargar más productos
            </Button>
          ) : null}
        </>
      )}

      {selected ? (
        <SaleSheet
          product={selected}
          currentUsdPrice={currentUsdPrice}
          onClose={() => setSelected(null)}
          onSold={handleSold}
        />
      ) : null}
    </div>
  );
}
