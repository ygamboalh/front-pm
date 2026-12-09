import { useMemo, useState } from 'react';
import {
  TbPhoto,
  TbSearch,
  TbShoppingCart,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Modal from '@/shared/components/ui/Modal';
import { Skeleton } from '@/shared/components/ui/Skeleton';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup, formatNumber } from '@/shared/lib/formatters';
import { productStatusLabel } from '@/shared/lib/status';
import { isNonCalculatedCategory } from '@/shared/lib/constants';
import { useConfiguration } from '@/features/configuracion/hooks';
import {
  useMarkProductSold,
  useProducts,
  useRegisterSaleInCash,
} from '@/features/productos/hooks';
import { computeProductCosts } from '@/features/productos/schema';

function SaleCard({ product, onSelect }) {
  const image = resolveMediaThumbnail(product.productImage, 'small');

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
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <p className="text-sm font-semibold tabular-nums text-store-price">
            {formatCup(product.sellPrice)}
          </p>
          <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-brand-700 px-2 text-[10px] font-semibold text-white">
            <TbShoppingCart size={13} aria-hidden="true" /> Vender
          </span>
        </div>
      </div>
    </button>
  );
}

function SaleSheet({ product, onClose }) {
  const configurationQuery = useConfiguration();
  const markProductSold = useMarkProductSold();
  const registerSaleInCash = useRegisterSaleInCash();
  const [salePrice, setSalePrice] = useState(String(product.sellPrice ?? 0));
  const [clientPhone, setClientPhone] = useState('');
  const [priceError, setPriceError] = useState('');
  const [clientError, setClientError] = useState('');

  const currentUsdPrice = Number(configurationQuery.data?.usdPrice) || 0;
  const saleCost =
    currentUsdPrice > 0
      ? computeProductCosts(product, currentUsdPrice).totalCost
      : Number(product.totalCost) || 0;
  const priceNumber = Number(salePrice) || 0;
  const saleGain = Math.round(priceNumber - saleCost);
  const selling = markProductSold.isPending || registerSaleInCash.isPending;

  const handleConfirm = async () => {
    if (priceNumber <= 0) {
      setPriceError('Indica un precio mayor que 0');
      return;
    }

    const client = clientPhone.trim();
    if (client && !/^[0-9+\s()-]{6,}$/.test(client)) {
      setClientError('Escribe un teléfono válido');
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

      onClose();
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
              {product.category} · {formatCup(product.sellPrice)}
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
          onChange={(event) => {
            setSalePrice(event.target.value);
            setPriceError('');
          }}
        />

        <Input
          label="Teléfono del cliente"
          variant="light"
          type="tel"
          inputMode="tel"
          placeholder="Opcional · 5354805750"
          error={clientError || undefined}
          value={clientPhone}
          onChange={(event) => {
            setClientPhone(event.target.value);
            setClientError('');
          }}
        />

        <div className="flex items-center justify-between gap-3 rounded-xl bg-store-soft px-3 py-2">
          <span className="text-[10px] uppercase tracking-wide text-store-ink-faint">
            Ganancia estimada
          </span>
          <span
            className={`text-sm font-semibold tabular-nums ${
              saleGain >= 0 ? 'text-store-gain' : 'text-store-danger'
            }`}
          >
            {formatCup(saleGain)}
          </span>
        </div>

        <p className="text-[10px] text-store-ink-faint">
          Coste actual: {formatCup(saleCost)}
        </p>
      </div>
    </Modal>
  );
}

export default function StoreAdminSell() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const term = useDebounce(search, 300);

  const receivedFilters = useMemo(
    () => ({
      page: 1,
      pageSize: 100,
      search: term,
      status: 'Recibido',
      stock: 'stock',
    }),
    [term],
  );
  const availableFilters = useMemo(
    () => ({
      page: 1,
      pageSize: 100,
      search: term,
      status: 'Disponible',
      stock: 'stock',
    }),
    [term],
  );

  const receivedQuery = useProducts(receivedFilters);
  const availableQuery = useProducts(availableFilters);
  const loading = receivedQuery.isLoading || availableQuery.isLoading;

  const items = useMemo(() => {
    const list = [
      ...(receivedQuery.data?.items ?? []),
      ...(availableQuery.data?.items ?? []),
    ];
    const seen = new Set();
    const result = [];

    for (const product of list) {
      const key = product.documentId || product.id;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(product);
    }

    return result;
  }, [receivedQuery.data, availableQuery.data]);

  return (
    <div className="space-y-3">
      <Input
        icon={TbSearch}
        iconSize={18}
        variant="light"
        placeholder="Buscar producto para vender"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Buscar producto para vender"
      />

      <div className="flex items-center justify-between">
        <p className="text-[11px] text-store-ink-muted">
          {loading ? 'Cargando productos…' : `${formatNumber(items.length)} productos en tienda`}
        </p>
      </div>

      {loading ? (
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
                <Skeleton light className="h-7 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-store-line bg-store-surface/60 px-4 py-10 text-center text-xs text-store-ink-muted">
          No hay productos disponibles para vender con este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((product) => (
            <SaleCard
              key={product.documentId || product.id}
              product={product}
              onSelect={setSelected}
            />
          ))}
        </div>
      )}

      {selected ? (
        <SaleSheet product={selected} onClose={() => setSelected(null)} />
      ) : null}
    </div>
  );
}
