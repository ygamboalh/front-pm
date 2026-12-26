import { useEffect, useMemo, useState } from 'react';
import {
  TbArrowDown,
  TbArrowUp,
  TbBox,
  TbCalendarMonth,
  TbCopy,
  TbEye,
  TbFilterOff,
  TbHome,
  TbPencil,
  TbPhoto,
  TbPlayerPlayFilled,
  TbPlus,
  TbSearch,
  TbShoppingCart,
  TbSun,
  TbTrash,
  TbTruckDelivery,
  TbUser,
  TbUserCheck,
  TbVideoOff,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import CategoryIcon from '@/shared/components/CategoryIcon';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import Badge from '@/shared/components/ui/Badge';
import Pagination from '@/shared/components/ui/Pagination';
import Spinner from '@/shared/components/ui/Spinner';
import ErrorState from '@/shared/components/ui/ErrorState';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableSkeleton,
} from '@/shared/components/ui/Table';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatDate, formatCup, formatNumber, formatUsd } from '@/shared/lib/formatters';
import { SENT_BY_LABELS, isNonCalculatedCategory } from '@/shared/lib/constants';
import { deliveredStatusVariant, productStatusLabel } from '@/shared/lib/status';
import { cn } from '@/shared/lib/cn';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useDisclosure } from '@/shared/hooks/useDisclosure';
import { useConfiguration } from '@/features/configuracion/hooks';
import { useOrders } from '@/features/orders/hooks';
import { marginPercent } from '@/shared/lib/margins';
import { computeProductCosts, computeSuggestedPrice } from '../schema';
import {
  PRODUCT_CATEGORY_OPTIONS,
  toSelectOptions,
} from '../constants';
import {
  useDeleteProduct,
  useMarkProductSold,
  useMarkProductShipped,
  useProductStats,
  useProductTypes,
  useProducts,
  useRegisterSaleInCash,
  useRegisterShippingInCash,
  useReturnProductToStore,
  useSalesSummary,
} from '../hooks';
import ProductFormModal from '../components/ProductFormModal';
import ProductDetailModal from '../components/ProductDetailModal';
import ProductVendorModal from '../components/ProductVendorModal';
import StoreVideoModal from '@/features/tienda-online/components/StoreVideoModal';
import { getYouTubeId } from '@/features/tienda-online/api';
import { getShoppingCode } from '@/features/compras/api';

const PAGE_SIZE = 10;
const percentFormatter = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
});
const STOCK_OPTIONS = [
  { value: '', label: 'Todo el inventario' },
  { value: 'stock', label: 'En stock' },
  { value: 'vendor', label: 'En gestor' },
  { value: 'ordered', label: 'Pedidos' },
];

const RESERVED_OPTIONS = [
  { value: '', label: 'Todas las compras' },
  { value: 'reserved', label: 'Solo reservados' },
];

const SHIPPING_STATUS_OPTIONS = [
  { value: '', label: 'Comprados y enviados' },
  { value: 'Comprado', label: 'Comprados' },
  { value: 'Enviado', label: 'Enviados' },
];

const PURCHASE_ORIGIN_OPTIONS = [
  { value: '', label: 'Todos los orígenes' },
  { value: 'internet', label: 'Comprados en internet' },
  { value: 'local', label: 'Comprados locales' },
];

const TIENDA_SORT_FIELDS = [
  { value: 'productCreatedAt', label: 'Fecha de alta' },
  { value: 'arrivedAt', label: 'Fecha de llegada' },
  { value: 'buyDate', label: 'Fecha de compra' },
  { value: 'sellPrice', label: 'Precio' },
  { value: 'outPrice', label: 'P. local' },
  { value: 'totalCost', label: 'Coste' },
  { value: 'gainPlanned', label: 'Ganancia' },
  { value: 'gainPercent', label: '% de ganancia' },
  { value: 'productDescription', label: 'Nombre' },
  { value: 'category', label: 'Categoría' },
  { value: 'weight', label: 'Peso' },
];

const MODES = {
  tienda: {
    status: 'Recibido',
    title: 'Tienda',
    description: 'Productos recibidos y disponibles para la venta.',
    tableTitle: 'Productos en tienda',
    emptyTitle: 'No hay productos recibidos',
    emptyDescription: 'Los productos aparecerán aquí cuando marques su llegada.',
    showCreate: false,
    showReport: true,
    showVendor: true,
    showStats: true,
    sellAction: 'sell',
    dateFilter: false,
    stockFilter: true,
    soldColumns: false,
    purchaseColumns: false,
    columnCount: 12,
    sort: 'productCreatedAt:desc',
    wideTable: true,
  },
  comprados: {
    status: 'Comprado',
    statuses: ['Comprado', 'Enviado'],
    title: 'Comprados',
    description: 'Productos comprados pendientes de recibir.',
    tableTitle: 'Productos comprados',
    emptyTitle: 'No hay productos comprados',
    emptyDescription: 'Registra un producto para empezar a controlar tus compras.',
    showCreate: true,
    showReport: false,
    showVendor: false,
    showStats: false,
    reservedFilter: true,
    sellAction: 'detail',
    dateFilter: false,
    stockFilter: false,
    soldColumns: false,
    purchaseColumns: true,
    columnCount: 12,
    sort: 'buyDate:asc',
    wideTable: true,
  },
  vendidos: {
    status: 'Vendido',
    title: 'Vendidos',
    description: 'Productos vendidos y su resultado.',
    tableTitle: 'Productos vendidos',
    emptyTitle: 'Todavía no hay ventas',
    emptyDescription: 'Los productos vendidos aparecerán en esta lista.',
    showCreate: false,
    showReport: false,
    showVendor: false,
    showStats: false,
    sellAction: 'manage',
    dateFilter: true,
    stockFilter: false,
    soldColumns: true,
    purchaseColumns: false,
    columnCount: 8,
    sort: 'productCreatedAt:desc',
    wideTable: false,
  },
};

function isInStock(product) {
  const vendor = (product.takenByVendor || '').trim();
  return !vendor || vendor === 'En stock' || vendor === 'No asignado';
}

function capitalize(value) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function CompactStat({ label, value, tone }) {
  return (
    <div className="flex flex-col leading-tight">
      <span className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
        {label}
      </span>
      <span className={cn('text-sm font-semibold tabular-nums', tone)}>{value}</span>
    </div>
  );
}

function SalesMiniRow({ title, subtitle, icon: Icon, tone, data, loading }) {
  const isToday = tone === 'today';
  const amount = Number(data.amount) || 0;
  const gain = Number(data.gain) || 0;
  const percent = marginPercent(gain, amount);

  return (
    <div className="flex items-center gap-2 px-2 py-1.5">
      <span
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-md ring-1 ring-inset',
          isToday
            ? 'bg-price/10 text-price ring-price/20'
            : 'bg-percent/10 text-percent ring-percent/20',
        )}
      >
        <Icon size={21} aria-hidden="true" />
      </span>

      <div className="min-w-0 w-[110px] shrink-0">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
          {title}
        </p>
        <p className="truncate text-[9px] text-ink-faint">{subtitle}</p>
      </div>

      <div className="ml-auto flex items-center gap-3 text-right">
        <div>
          <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-ink-faint">
            Productos
          </p>
          <p className="text-sm font-semibold tabular-nums text-ink">
            {loading ? '—' : formatNumber(data.count)}
          </p>
        </div>
        <div>
          <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-ink-faint">
            Importe
          </p>
          <p className="text-sm font-semibold tabular-nums text-price">
            {loading ? '—' : formatCup(data.amount)}
          </p>
        </div>
        <div>
          <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-ink-faint">
            Ganancia
          </p>
          <p
            className={cn(
              'text-sm font-semibold tabular-nums',
              (data.gain || 0) >= 0 ? 'text-gain' : 'text-danger',
            )}
          >
            {loading ? '—' : formatCup(data.gain)}
          </p>
        </div>
        <div title="Margen de ganancia sobre el precio de venta">
          <p className="whitespace-nowrap text-[9px] uppercase tracking-wide text-ink-faint">
            % margen
          </p>
          <p
            className={cn(
              'text-sm font-semibold tabular-nums',
              percent >= 0 ? 'text-percent' : 'text-danger',
            )}
          >
            {loading ? '—' : `${percentFormatter.format(percent)} %`}
          </p>
        </div>
      </div>
    </div>
  );
}

function ActionIcon({ label, onClick, children, danger = false, tone = 'default', disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cn(
        'rounded-md p-1.5 transition',
        disabled && 'cursor-wait opacity-50',
        danger
          ? 'text-ink-faint hover:bg-danger/10 hover:text-danger'
          : tone === 'percent'
            ? 'text-ink-faint hover:bg-percent/10 hover:text-percent'
            : tone === 'warning'
              ? 'text-price/80 hover:bg-price/10 hover:text-price'
              : 'text-ink-faint hover:bg-surface-hover hover:text-ink-soft',
      )}
    >
      {children}
    </button>
  );
}

export default function ProductosPage({ mode = 'tienda' }) {
  const config = MODES[mode] || MODES.tienda;
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [category, setCategory] = useState('');
  const [purchaseOrigin, setPurchaseOrigin] = useState('');
  const [sortField, setSortField] = useState('productCreatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [stock, setStock] = useState('');
  const [reservedOnly, setReservedOnly] = useState('');
  const [shippingStatus, setShippingStatus] = useState('');
  const [saleDate, setSaleDate] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [duplicating, setDuplicating] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [vendorTarget, setVendorTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [videoTarget, setVideoTarget] = useState(null);
  const [navDirection, setNavDirection] = useState('next');

  const formModal = useDisclosure();
  const detailModal = useDisclosure();
  const deleteDialog = useDisclosure();
  const vendorModal = useDisclosure();
  const returnDialog = useDisclosure();

  const filters = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch,
      status: config.statuses
        ? shippingStatus || config.statuses
        : config.status,
      category,
      purchaseOrigin: config.stockFilter ? purchaseOrigin : '',
      stock: config.dateFilter ? '' : stock,
      reserved: config.reservedFilter ? reservedOnly : '',
      soldDate: config.dateFilter ? saleDate : '',
      sort: config.stockFilter
        ? `${sortField}:${sortDir}`
        : config.sort,
    }),
    [
      page,
      debouncedSearch,
      config.status,
      config.statuses,
      config.dateFilter,
      config.sort,
      config.reservedFilter,
      config.stockFilter,
      category,
      purchaseOrigin,
      sortField,
      sortDir,
      stock,
      reservedOnly,
      shippingStatus,
      saleDate,
    ],
  );

  const productsQuery = useProducts(filters);
  const typesQuery = useProductTypes();
  const ordersQuery = useOrders();
  const statsQuery = useProductStats(config.status, { enabled: config.showStats });
  const salesQuery = useSalesSummary();
  const configurationQuery = useConfiguration();
  const markProductSold = useMarkProductSold();
  const markProductShipped = useMarkProductShipped();
  const registerSaleInCash = useRegisterSaleInCash();
  const registerShippingInCash = useRegisterShippingInCash();
  const returnProductToStore = useReturnProductToStore();
  const deleteProduct = useDeleteProduct();
  const [shippingProductId, setShippingProductId] = useState(null);

  const items = useMemo(() => productsQuery.data?.items ?? [], [productsQuery.data]);
  const meta = productsQuery.data?.meta ?? { page: 1, pageCount: 1, total: 0 };

  const activeModalProduct = formModal.isOpen ? editing : selected;
  const modalIndex = useMemo(() => {
    if (!activeModalProduct) return -1;
    const activeId = activeModalProduct.documentId || activeModalProduct.id;
    return items.findIndex(
      (item) => (item.documentId || item.id) === activeId,
    );
  }, [activeModalProduct, items]);
  const canGoPrev = modalIndex > 0;
  const canGoNext = modalIndex >= 0 && modalIndex < items.length - 1;
  const modalPosition = modalIndex >= 0 ? modalIndex + 1 : 0;
  const modalTotal = items.length;

  const ordersByCode = useMemo(() => {
    const map = {};
    for (const order of ordersQuery.data ?? []) {
      if (order.code) map[order.code] = order;
    }
    return map;
  }, [ordersQuery.data]);

  const editingReservedBy = editing?.reservedForOrder
    ? ordersByCode[editing.reservedForOrder]?.clientPhoneNumber || ''
    : '';

  const categoryOptions = useMemo(() => {
    const types = typesQuery.data ?? [];
    const base = types.length > 0 ? types : PRODUCT_CATEGORY_OPTIONS;
    const legacy = PRODUCT_CATEGORY_OPTIONS.filter((value) => !base.includes(value));
    return toSelectOptions([...base, ...legacy]);
  }, [typesQuery.data]);
  const stats = statsQuery.data ?? null;
  const sales = salesQuery.data ?? {
    today: { count: 0, amount: 0, gain: 0 },
    month: { count: 0, amount: 0, gain: 0 },
  };
  const currentUsdPrice = Number(configurationQuery.data?.usdPrice) || 0;
  const hasFilters = config.dateFilter
    ? Boolean(debouncedSearch || category || saleDate)
    : Boolean(
        debouncedSearch ||
          category ||
          purchaseOrigin ||
          stock ||
          reservedOnly ||
          shippingStatus,
      );

  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    category,
    purchaseOrigin,
    sortField,
    sortDir,
    stock,
    reservedOnly,
    shippingStatus,
    saleDate,
  ]);

  const openCreate = () => {
    setEditing(null);
    setDuplicating(null);
    formModal.open();
  };

  const openDuplicate = (product) => {
    detailModal.close();
    setEditing(null);
    setDuplicating(product);
    setNavDirection('next');
    formModal.open();
  };

  const closeFormModal = () => {
    setDuplicating(null);
    setEditing(null);
    formModal.close();
  };

  const openDetail = (product) => {
    setNavDirection('next');
    setSelected(product);
    detailModal.open();
  };

  const openEdit = (product) => {
    detailModal.close();
    setNavDirection('next');
    setDuplicating(null);
    setEditing(product);
    formModal.open();
  };

  const navigateProduct = (delta) => {
    if (modalIndex < 0) return;

    const nextProduct = items[modalIndex + delta];
    if (!nextProduct) return;

    setNavDirection(delta > 0 ? 'next' : 'prev');

    if (formModal.isOpen) {
      setEditing(nextProduct);
      return;
    }

    if (detailModal.isOpen) {
      setSelected(nextProduct);
    }
  };

  const openVendor = (product) => {
    detailModal.close();
    setVendorTarget(product);
    vendorModal.open();
  };

  const requestDelete = (product) => {
    detailModal.close();
    setDeleteTarget(product);
    deleteDialog.open();
  };

  const requestReturn = (product) => {
    detailModal.close();
    setReturnTarget(product);
    returnDialog.open();
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setPurchaseOrigin('');
    setStock('');
    setReservedOnly('');
    setShippingStatus('');
    setSaleDate('');
  };

  const handleMarkShipped = async (product) => {
    const key = product.documentId || product.id;
    setShippingProductId(key);

    try {
      await markProductShipped.mutateAsync({
        documentId: product.documentId,
        current: product,
      });

      let cashRegistered = true;

      try {
        await registerShippingInCash.mutateAsync({ product });
      } catch {
        cashRegistered = false;
      }

      if (cashRegistered) {
        toast.success('Producto marcado como enviado y envío registrado en Caja');
      } else {
        toast.error(
          'Producto marcado como enviado, pero no se pudo registrar el envío en Caja. Regístralo manualmente.',
        );
      }
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo marcar el producto como enviado'),
      );
    } finally {
      setShippingProductId(null);
    }
  };

  const handleMarkSold = async (soldPrice, soldToClient) => {
    if (!selected) return;

    try {
      const currentUsdPrice = Number(configurationQuery.data?.usdPrice) || 0;
      const saleCost =
        currentUsdPrice > 0
          ? computeProductCosts(selected, currentUsdPrice).totalCost
          : Number(selected.totalCost) || 0;

      await markProductSold.mutateAsync({
        documentId: selected.documentId,
        current: selected,
        soldPrice,
        cost: saleCost,
        soldToClient,
      });

      const skipCash = isNonCalculatedCategory(selected.category);
      let cashRegistered = true;

      if (!skipCash) {
        try {
          await registerSaleInCash.mutateAsync({ product: selected, soldPrice });
        } catch {
          cashRegistered = false;
        }
      }

      detailModal.close();

      if (skipCash) {
        toast.success('Conjunto vendido. No afecta Caja ni los informes.');
      } else if (cashRegistered) {
        toast.success('Producto vendido');
      } else {
        toast.error(
          'Producto vendido, pero no se pudo registrar el ingreso en Caja. Regístralo manualmente.',
        );
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo vender el producto'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteProduct.mutateAsync(deleteTarget.documentId);
      toast.success('Producto eliminado');
      deleteDialog.close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar el producto'));
    }
  };

  const confirmReturn = async () => {
    if (!returnTarget) return;

    try {
      await returnProductToStore.mutateAsync({
        documentId: returnTarget.documentId,
        current: returnTarget,
      });
      toast.success('Producto reintegrado a la tienda');
      returnDialog.close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo reintegrar el producto'));
    }
  };

  const now = new Date();
  const todayLabel = capitalize(
    new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(now),
  );
  const monthLabel = capitalize(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(now),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catálogo"
        title={config.title}
        description={config.description}
        actions={
          config.showCreate ? (
            <Button onClick={openCreate}>
              <TbPlus size={26} /> Nuevo producto
            </Button>
          ) : config.showReport ? (
            <div className="w-[470px] max-w-full divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface-raised/40">
              <SalesMiniRow
                title="Ventas de hoy"
                subtitle={todayLabel}
                icon={TbSun}
                tone="today"
                data={sales.today}
                loading={salesQuery.isLoading}
              />
              <SalesMiniRow
                title="Ventas del mes"
                subtitle={monthLabel}
                icon={TbCalendarMonth}
                tone="month"
                data={sales.month}
                loading={salesQuery.isLoading}
              />
            </div>
          ) : undefined
        }
      />

      {!config.stockFilter ? (
        <Card className="p-4">
          <div
            className={cn(
              'grid gap-3 md:grid-cols-2',
              config.dateFilter
                ? 'xl:grid-cols-[minmax(0,1fr)_200px_190px_auto]'
                : config.reservedFilter
                  ? 'xl:grid-cols-[minmax(0,1fr)_180px_180px_170px_auto]'
                  : 'xl:grid-cols-[minmax(0,1fr)_200px_auto]',
            )}
          >
            <Input
              icon={TbSearch}
              placeholder="Buscar por descripción, categoría, tienda o gestor"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar productos"
            />
            <Select
              aria-label="Filtrar por categoría"
              placeholder="Todas las categorías"
              options={categoryOptions}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
            {config.reservedFilter ? (
              <Select
                aria-label="Filtrar por reserva"
                options={RESERVED_OPTIONS}
                value={reservedOnly}
                onChange={(event) => setReservedOnly(event.target.value)}
              />
            ) : null}
            {config.statuses ? (
              <Select
                aria-label="Filtrar por estado de envío"
                options={SHIPPING_STATUS_OPTIONS}
                value={shippingStatus}
                onChange={(event) => setShippingStatus(event.target.value)}
              />
            ) : null}
            {config.dateFilter ? (
              <Input
                type="date"
                aria-label="Filtrar ventas por fecha"
                value={saleDate}
                onChange={(event) => setSaleDate(event.target.value)}
              />
            ) : null}
            <Button variant="secondary" onClick={clearFilters} disabled={!hasFilters}>
              <TbFilterOff size={24} /> Limpiar
            </Button>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title={config.tableTitle}
          description={`${formatNumber(meta.total)} productos en este filtro`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {config.stockFilter ? (
                <>
                  <div className="w-52 max-w-full">
                    <Input
                      icon={TbSearch}
                      placeholder="Buscar producto"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      aria-label="Buscar productos"
                    />
                  </div>
                  <div className="w-52 max-w-full">
                    <Select
                      aria-label="Filtrar por categoría"
                      placeholder="Todas las categorías"
                      options={categoryOptions}
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    />
                  </div>
                  <div className="w-52 max-w-full">
                    <Select
                      aria-label="Filtrar por origen de compra"
                      options={PURCHASE_ORIGIN_OPTIONS}
                      value={purchaseOrigin}
                      onChange={(event) => setPurchaseOrigin(event.target.value)}
                    />
                  </div>
                  <div className="w-44 max-w-full">
                    <Select
                      aria-label="Filtrar por ubicación"
                      options={STOCK_OPTIONS}
                      value={stock}
                      onChange={(event) => setStock(event.target.value)}
                    />
                  </div>
                  <div className="flex max-w-full items-center gap-1.5">
                    <div className="w-48 max-w-full">
                      <Select
                        aria-label="Ordenar productos"
                        options={TIENDA_SORT_FIELDS}
                        value={sortField}
                        onChange={(event) => setSortField(event.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
                      }
                      aria-label={
                        sortDir === 'asc'
                          ? 'Orden ascendente, cambiar a descendente'
                          : 'Orden descendente, cambiar a ascendente'
                      }
                      title={sortDir === 'asc' ? 'Ascendente' : 'Descendente'}
                      className="inline-flex h-[42px] shrink-0 items-center gap-1 rounded-lg border border-line bg-surface-raised px-3 text-[11px] font-semibold text-ink-soft transition hover:bg-surface-hover hover:text-ink"
                    >
                      {sortDir === 'asc' ? (
                        <TbArrowUp size={16} aria-hidden="true" />
                      ) : (
                        <TbArrowDown size={16} aria-hidden="true" />
                      )}
                      {sortDir === 'asc' ? 'Asc' : 'Desc'}
                    </button>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={clearFilters}
                    disabled={!hasFilters}
                    className="h-[42px] gap-1.5 px-3 text-xs"
                  >
                    <TbFilterOff size={18} /> Limpiar
                  </Button>
                </>
              ) : null}
              {config.showStats ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-canvas/40 px-3 py-1.5">
                  <CompactStat
                    label="Total"
                    value={stats ? formatNumber(stats.total) : '—'}
                    tone="text-ink"
                  />
                  <span className="hidden h-6 w-px bg-line sm:block" />
                  <CompactStat
                    label="En stock"
                    value={stats ? formatNumber(stats.inStock) : '—'}
                    tone="text-gain"
                  />
                  <span className="hidden h-6 w-px bg-line sm:block" />
                  <CompactStat
                    label="En gestor"
                    value={stats ? formatNumber(stats.withVendor) : '—'}
                    tone="text-percent"
                  />
                </div>
              ) : null}
              {productsQuery.isFetching && !productsQuery.isLoading ? (
                <Spinner size="sm" className="text-brand-500" label="Actualizando" />
              ) : null}
            </div>
          }
        />

        {productsQuery.isError ? (
          <ErrorState
            title="No se pudieron cargar los productos"
            error={productsQuery.error}
            onRetry={productsQuery.refetch}
          />
        ) : (
          <Table
            className={cn(
              config.wideTable &&
                '[&_th]:px-2 [&_td]:px-2 [&_th]:py-2.5',
              config.stockFilter
                ? '[&_td]:py-1'
                : config.wideTable
                  ? '[&_td]:py-2.5'
                  : undefined,
            )}
          >
            <TableHead>
              <TableRow>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Compra</TableHeaderCell>
                {config.soldColumns ? (
                  <>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell align="right">Precio vendido</TableHeaderCell>
                    <TableHeaderCell align="right">Coste total</TableHeaderCell>
                    <TableHeaderCell align="right">Ganancia real</TableHeaderCell>
                    <TableHeaderCell>Fecha de venta</TableHeaderCell>
                  </>
                ) : config.purchaseColumns ? (
                  <>
                    <TableHeaderCell title="Fecha de compra">Fecha compra</TableHeaderCell>
                    <TableHeaderCell align="right">Días</TableHeaderCell>
                    <TableHeaderCell align="right" title="Precio de tienda">
                      P. tienda
                    </TableHeaderCell>
                    <TableHeaderCell align="right">Precio</TableHeaderCell>
                    <TableHeaderCell align="right">Precio USD</TableHeaderCell>
                    <TableHeaderCell align="right">Coste</TableHeaderCell>
                    <TableHeaderCell align="right" title="Ganancia planificada">
                      Ganancia
                    </TableHeaderCell>
                    <TableHeaderCell align="right">Peso</TableHeaderCell>
                    <TableHeaderCell>Envío</TableHeaderCell>
                  </>
                ) : (
                  <>
                    <TableHeaderCell>Ubicación</TableHeaderCell>
                    <TableHeaderCell align="right">Días</TableHeaderCell>
                    <TableHeaderCell align="right">Precio</TableHeaderCell>
                    <TableHeaderCell
                      align="right"
                      title="Precio para clientes que compran directamente en tu lugar de trabajo"
                    >
                      P. local
                    </TableHeaderCell>
                    <TableHeaderCell
                      align="right"
                      title="Precio calculado con el USD de Configuración y el % de margen del producto"
                    >
                      USD actual
                    </TableHeaderCell>
                    <TableHeaderCell
                      align="right"
                      title="Coste registrado al momento de la compra"
                    >
                      Coste
                    </TableHeaderCell>
                    <TableHeaderCell
                      align="right"
                      title="Ganancia planificada al momento de la compra"
                    >
                      Ganancia
                    </TableHeaderCell>
                    <TableHeaderCell>Llegada</TableHeaderCell>
                    <TableHeaderCell align="right">Peso</TableHeaderCell>
                  </>
                )}
                <TableHeaderCell align="right">Acciones</TableHeaderCell>
              </TableRow>
            </TableHead>

            {productsQuery.isLoading ? (
              <TableSkeleton rows={5} columns={config.columnCount} />
            ) : (
              <TableBody>
                {items.length === 0 ? (
                  <TableEmpty
                    colSpan={config.columnCount}
                    icon={hasFilters ? TbSearch : TbBox}
                    title={hasFilters ? 'Sin resultados' : config.emptyTitle}
                    description={
                      hasFilters
                        ? 'Prueba con otro término o cambia los filtros.'
                        : config.emptyDescription
                    }
                  >
                    {hasFilters ? (
                      <Button size="sm" variant="secondary" onClick={clearFilters}>
                        Quitar filtros
                      </Button>
                    ) : config.showCreate ? (
                      <Button size="sm" onClick={openCreate}>
                        <TbPlus size={24} /> Crear producto
                      </Button>
                    ) : null}
                  </TableEmpty>
                ) : (
                  items.map((product) => {
                    const thumbnail = resolveMediaThumbnail(product.productImage, 'thumbnail');
                    const inStock = isInStock(product);
                    const gain = Number(product.gainPlanned) || 0;
                    const rowPrice = Number(product.sellPrice) || 0;
                    const isLocal = product.purchaseOrigin === 'local';
                    const currentCost =
                      currentUsdPrice > 0
                        ? computeProductCosts(product, currentUsdPrice).totalCost
                        : Number(product.totalCost) || 0;
                    const rowGainPercent =
                      currentCost > 0 && rowPrice > 0
                        ? Math.round(marginPercent(rowPrice - currentCost, rowPrice))
                        : null;
                    const rowOutPrice =
                      Number(product.outPrice) || Number(product.sellPrice) || 0;
                    const rowOutGainPercent =
                      currentCost > 0 && rowOutPrice > 0
                        ? Math.round(
                            marginPercent(rowOutPrice - currentCost, rowOutPrice),
                          )
                        : null;
                    const stockStart =
                      product.arrivedAt ||
                      product.buyDate ||
                      product.productCreatedAt;
                    const stockStartTime = stockStart
                      ? new Date(stockStart).getTime()
                      : NaN;
                    const daysInStock = Number.isFinite(stockStartTime)
                      ? Math.max(
                          0,
                          Math.floor((Date.now() - stockStartTime) / 86400000),
                        )
                      : null;
                    const purchaseStart =
                      product.buyDate || product.productCreatedAt;
                    const purchaseStartTime = purchaseStart
                      ? new Date(purchaseStart).getTime()
                      : NaN;
                    const daysSincePurchase = Number.isFinite(purchaseStartTime)
                      ? Math.max(
                          0,
                          Math.floor(
                            (Date.now() - purchaseStartTime) / 86400000,
                          ),
                        )
                      : null;
                    const usdPriceToday =
                      currentUsdPrice > 0
                        ? computeSuggestedPrice(product, currentUsdPrice)
                        : null;
                    const usdActualGainPercent =
                      currentCost > 0 && Number(usdPriceToday) > 0
                        ? Math.round(
                            marginPercent(
                              Number(usdPriceToday) - currentCost,
                              Number(usdPriceToday),
                            ),
                          )
                        : null;
                    const belowUsdReference =
                      Number(usdPriceToday) > 0 &&
                      rowPrice > 0 &&
                      rowPrice < Number(usdPriceToday);

                    return (
                      <TableRow key={product.documentId || product.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              {thumbnail ? (
                                <img
                                  src={thumbnail}
                                  alt={product.productDescription || 'Producto'}
                                  className={cn(
                                    'rounded-lg object-cover ring-1 ring-line',
                                    config.stockFilter ? 'h-14 w-14' : 'h-11 w-11',
                                  )}
                                />
                              ) : (
                                <span
                                  className={cn(
                                    'flex items-center justify-center rounded-lg bg-surface-raised text-ink-faint',
                                    config.stockFilter ? 'h-14 w-14' : 'h-11 w-11',
                                  )}
                                >
                                  <TbPhoto size={27} aria-hidden="true" />
                                </span>
                              )}
                              {mode === 'tienda' || mode === 'comprados' ? (
                                <button
                                  type="button"
                                  onClick={() => openDuplicate(product)}
                                  aria-label={`Duplicar ${product.productDescription || 'producto'}`}
                                  title="Duplicar producto"
                                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white shadow-md ring-2 ring-surface transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                                >
                                  <TbCopy size={11} aria-hidden="true" />
                                </button>
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <div className="flex min-w-0 items-center gap-1.5">
                                {product.productLink ? (
                                  <a
                                    href={product.productLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={product.productLink}
                                    className={cn(
                                      'truncate font-medium text-brand-300 hover:text-brand-200 hover:underline',
                                      config.purchaseColumns ? 'max-w-[220px]' : 'max-w-[260px]',
                                    )}
                                  >
                                    {product.productDescription || '—'}
                                  </a>
                                ) : (
                                  <p
                                    className={cn(
                                      'truncate font-medium text-ink',
                                      config.purchaseColumns ? 'max-w-[220px]' : 'max-w-[260px]',
                                    )}
                                  >
                                    {product.productDescription || '—'}
                                  </p>
                                )}
                                {product.reservedForOrder ? (
                                  <Badge
                                    variant={
                                      product.deliveredStatus === 'Comprado'
                                        ? 'warning'
                                        : 'brand'
                                    }
                                    className="shrink-0 !px-1.5 !py-0 !text-[9px]"
                                  >
                                    {product.deliveredStatus === 'Comprado'
                                      ? 'Reservado'
                                      : 'Pedido'}
                                  </Badge>
                                ) : null}
                                {/*
                                 * Señal rápida de si el producto tiene video de
                                 * YouTube. Con video se puede abrir; sin video se
                                 * muestra apagado para detectar los que faltan.
                                 */}
                                {getYouTubeId(product.videoUrl) ? (
                                  <button
                                    type="button"
                                    onClick={() => setVideoTarget(product)}
                                    title={`Ver video: ${product.videoUrl}`}
                                    aria-label={`Ver video de ${product.productDescription || 'producto'}`}
                                    className="shrink-0 rounded-full bg-brand-500/15 p-0.5 text-brand-300 transition hover:bg-brand-500/25 hover:text-brand-200"
                                  >
                                    <TbPlayerPlayFilled size={13} aria-hidden="true" />
                                  </button>
                                ) : (
                                  <span
                                    title="Sin video"
                                    aria-label="Sin video"
                                    className="shrink-0 rounded-full bg-surface-raised p-0.5 text-ink-faint/60"
                                  >
                                    <TbVideoOff size={13} aria-hidden="true" />
                                  </span>
                                )}
                                {config.purchaseColumns ? (
                                  <Badge
                                    variant={deliveredStatusVariant(
                                      product.deliveredStatus,
                                    )}
                                    className="shrink-0 !px-1.5 !py-0 !text-[9px]"
                                  >
                                    {productStatusLabel(product.deliveredStatus)}
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="flex items-center gap-1 text-xs text-ink-muted">
                                <CategoryIcon
                                  category={product.category}
                                  size={18}
                                />
                                <span className="truncate">
                                  {product.category || 'Sin categoría'} ·{' '}
                                  {isLocal
                                    ? 'Compra local'
                                    : product.shopName || 'Sin tienda'}
                                  {product.condition ? ` · ${product.condition}` : ''}
                                </span>
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs">
                          {product.shopping ? (
                            <span className="font-medium text-ink-soft">
                              {getShoppingCode(product.shopping)}
                            </span>
                          ) : (
                            <span className="text-ink-faint">Sin compra</span>
                          )}
                        </TableCell>
                        {config.soldColumns ? (
                          <>
                            <TableCell>
                              <Badge
                                variant={deliveredStatusVariant(product.deliveredStatus)}
                              >
                                {productStatusLabel(product.deliveredStatus)}
                              </Badge>
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap font-semibold tabular-nums !text-price"
                            >
                              {formatCup(product.soldPrice)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap tabular-nums"
                            >
                              {formatCup(product.totalCost)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                (Number(product.gainReal) || 0) >= 0
                                  ? '!text-gain'
                                  : '!text-danger',
                              )}
                            >
                              {formatCup(product.gainReal)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-ink-soft">
                              {formatDate(product.soldDate)}
                            </TableCell>
                          </>
                        ) : config.purchaseColumns ? (
                          <>
                            <TableCell className="whitespace-nowrap text-ink-soft">
                              {formatDate(product.buyDate)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap text-xs tabular-nums"
                            >
                              {daysSincePurchase === null ? (
                                <span className="text-ink-faint">—</span>
                              ) : (
                                <span
                                  className={cn(
                                    'inline-flex items-center rounded-md px-1.5 py-0.5 font-semibold',
                                    daysSincePurchase >= 30
                                      ? 'bg-danger/10 text-danger'
                                      : daysSincePurchase >= 15
                                        ? 'bg-price/10 text-price'
                                        : 'bg-brand-500/10 text-brand-300',
                                  )}
                                  title={`Comprado el ${formatDate(purchaseStart)}`}
                                >
                                  {formatNumber(daysSincePurchase)} d
                                </span>
                              )}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                isLocal ? 'text-ink-faint' : '!text-price',
                              )}
                            >
                              {isLocal ? '—' : formatUsd(product.shopPrice)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap font-semibold tabular-nums !text-price"
                            >
                              {formatCup(product.sellPrice)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                isLocal ? 'text-ink-faint' : '!text-price',
                              )}
                            >
                              {isLocal ? '—' : formatCup(product.usdPrice)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap tabular-nums"
                            >
                              {formatCup(product.totalCost)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                (Number(product.gainPlanned) || 0) >= 0
                                  ? '!text-gain'
                                  : '!text-danger',
                              )}
                            >
                              <p>{formatCup(product.gainPlanned)}</p>
                              <p
                                className="text-[10px] font-medium tabular-nums text-percent"
                                title="Margen sobre el precio de venta"
                              >
                                {Number(product.sellPrice) > 0
                                  ? `${percentFormatter.format(marginPercent(gain, product.sellPrice))}%`
                                  : '—'}
                              </p>
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap text-xs tabular-nums text-ink-muted"
                            >
                              {isLocal ? '—' : `${formatNumber(product.weight)} lb`}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-ink-muted">
                              {isLocal
                                ? 'Local'
                                : SENT_BY_LABELS[product.sentBy] || product.sentBy || '—'}
                            </TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell>
                              {inStock ? (
                                <span
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gain/10 text-gain ring-1 ring-inset ring-gain/25"
                                  title="En stock"
                                  aria-label="En stock"
                                >
                                  <TbHome size={16} aria-hidden="true" />
                                </span>
                              ) : (
                                <div
                                  className="flex max-w-[150px] items-center gap-1.5"
                                  title={`En gestor · ${product.takenByVendor}`}
                                >
                                  <span
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-percent/10 text-percent ring-1 ring-inset ring-percent/25"
                                    aria-label="En gestor"
                                  >
                                    <TbUser size={15} aria-hidden="true" />
                                  </span>
                                  <p className="truncate text-[11px] text-ink-muted">
                                    {product.takenByVendor}
                                  </p>
                                </div>
                              )}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap text-xs tabular-nums"
                            >
                              {daysInStock === null ? (
                                <span className="text-ink-faint">—</span>
                              ) : (
                                <span
                                  className={cn(
                                    'inline-flex items-center rounded-md px-1.5 py-0.5 font-semibold',
                                    daysInStock >= 30
                                      ? 'bg-danger/10 text-danger'
                                      : daysInStock >= 15
                                        ? 'bg-price/10 text-price'
                                        : 'bg-gain/10 text-gain',
                                  )}
                                  title={`En stock desde ${formatDate(stockStart)}`}
                                >
                                  {formatNumber(daysInStock)} d
                                </span>
                              )}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                belowUsdReference ? '!text-danger' : '!text-price',
                              )}
                              title={
                                belowUsdReference
                                  ? `El Precio está por debajo del USD actual (${formatCup(usdPriceToday)})`
                                  : undefined
                              }
                            >
                              {formatCup(product.sellPrice)}
                              {belowUsdReference ? (
                                <span className="ml-1 inline-flex items-center rounded bg-danger/10 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-danger">
                                  Bajo
                                </span>
                              ) : null}
                              {rowGainPercent !== null ? (
                                <span
                                  className="ml-1 text-[10px] font-medium tabular-nums text-percent"
                                  title="Margen sobre el precio de venta con el USD actual"
                                >
                                  <span className="mr-0.5 text-ink-faint">·</span>
                                  {rowGainPercent}%
                                </span>
                              ) : null}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap"
                              title="Precio para venta directa en tu lugar de trabajo"
                            >
                              <span className="inline-flex items-baseline gap-1 rounded-lg bg-gradient-to-r from-brand-600/30 via-percent/25 to-price/25 px-2 py-0.5 font-semibold tabular-nums text-brand-100 ring-1 ring-inset ring-brand-400/40 shadow-[0_0_12px_-4px_rgba(99,102,241,0.6)]">
                                {formatCup(rowOutPrice)}
                                {rowOutGainPercent !== null ? (
                                  <span
                                    className="text-[10px] font-medium text-percent"
                                    title="Margen sobre el precio de venta con el USD actual"
                                  >
                                    ·{rowOutGainPercent}%
                                  </span>
                                ) : null}
                              </span>
                            </TableCell>
                            <TableCell align="right" className="whitespace-nowrap">
                              <span className="inline-flex items-baseline gap-1 rounded-lg bg-gradient-to-r from-danger/40 via-price/35 to-price/20 px-2 py-0.5 font-semibold tabular-nums text-amber-100 ring-1 ring-inset ring-danger/45 shadow-[0_0_14px_-4px_rgba(244,63,94,0.75)]">
                                {usdPriceToday === null ? '—' : formatCup(usdPriceToday)}
                                {usdActualGainPercent !== null ? (
                                  <span
                                    className="text-[10px] font-medium text-price"
                                    title="Margen sobre el precio de venta actual"
                                  >
                                    ·{usdActualGainPercent}%
                                  </span>
                                ) : null}
                              </span>
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap tabular-nums"
                            >
                              {formatCup(product.totalCost)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className={cn(
                                'whitespace-nowrap font-semibold tabular-nums',
                                gain >= 0 ? '!text-gain' : '!text-danger',
                              )}
                            >
                              {formatCup(gain)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-ink-muted">
                              {formatDate(product.arrivedAt)}
                            </TableCell>
                            <TableCell
                              align="right"
                              className="whitespace-nowrap text-xs tabular-nums text-ink-muted"
                            >
                              {isLocal ? '—' : `${formatNumber(product.weight)} lb`}
                            </TableCell>
                          </>
                        )}
                        <TableCell align="right">
                          <div className="flex justify-end gap-1">
                            <ActionIcon
                              label={
                                config.sellAction === 'detail'
                                  ? `Ver detalle del producto ${product.productDescription || ''}`.trim()
                                  : config.sellAction === 'manage'
                                    ? `Gestionar venta del producto ${product.productDescription || ''}`.trim()
                                    : `Vender / ver producto ${product.productDescription || ''}`.trim()
                              }
                              onClick={() => openDetail(product)}
                              tone={config.sellAction === 'manage' ? 'warning' : 'default'}
                            >
                              {config.sellAction === 'detail' ? (
                                <TbEye size={17} />
                              ) : (
                                <TbShoppingCart size={17} />
                              )}
                            </ActionIcon>
                            {config.showVendor ? (
                              <ActionIcon
                                label={`Entregar a gestor ${product.productDescription || ''}`.trim()}
                                onClick={() => openVendor(product)}
                                tone="percent"
                              >
                                <TbUserCheck size={17} />
                              </ActionIcon>
                            ) : null}
                            {config.purchaseColumns &&
                            product.deliveredStatus === 'Comprado' ? (
                              <ActionIcon
                                label={`Marcar como enviado ${product.productDescription || ''}`.trim()}
                                onClick={() => handleMarkShipped(product)}
                                tone="percent"
                                disabled={
                                  shippingProductId ===
                                  (product.documentId || product.id)
                                }
                              >
                                <TbTruckDelivery size={17} />
                              </ActionIcon>
                            ) : null}
                            <ActionIcon
                              label={`Editar producto ${product.productDescription || ''}`.trim()}
                              onClick={() => openEdit(product)}
                            >
                              <TbPencil size={17} />
                            </ActionIcon>
                            <ActionIcon
                              label={`Eliminar producto ${product.productDescription || ''}`.trim()}
                              onClick={() => requestDelete(product)}
                              danger
                            >
                              <TbTrash size={17} />
                            </ActionIcon>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            )}
          </Table>
        )}

        {!productsQuery.isError ? (
          <Pagination
            page={meta.page ?? page}
            pageCount={meta.pageCount ?? 1}
            onChange={setPage}
            total={meta.total ?? 0}
            pageSize={meta.pageSize ?? PAGE_SIZE}
            itemLabel="productos"
          />
        ) : null}
      </Card>

      <ProductFormModal
        open={formModal.isOpen}
        onClose={closeFormModal}
        product={editing}
        duplicateProduct={duplicating}
        configuration={configurationQuery.data}
        reservedBy={editingReservedBy}
        onPrev={() => navigateProduct(-1)}
        onNext={() => navigateProduct(1)}
        hasPrev={canGoPrev}
        hasNext={canGoNext}
        position={modalPosition}
        total={modalTotal}
        slideDirection={navDirection}
      />

      <ProductDetailModal
        open={detailModal.isOpen}
        product={selected}
        mode={mode}
        configuration={configurationQuery.data}
        onClose={detailModal.close}
        onEdit={() => selected && openEdit(selected)}
        onDelete={() => selected && requestDelete(selected)}
        onSell={handleMarkSold}
        selling={markProductSold.isPending}
        onReturn={() => selected && requestReturn(selected)}
        returning={returnProductToStore.isPending}
        onPrev={() => navigateProduct(-1)}
        onNext={() => navigateProduct(1)}
        hasPrev={canGoPrev}
        hasNext={canGoNext}
        position={modalPosition}
        total={modalTotal}
        slideDirection={navDirection}
      />

      <ProductVendorModal
        open={vendorModal.isOpen}
        product={vendorTarget}
        onClose={vendorModal.close}
      />

      <ConfirmDialog
        open={deleteDialog.isOpen}
        onClose={deleteDialog.close}
        onConfirm={confirmDelete}
        title="Eliminar producto"
        description={`Vas a eliminar "${deleteTarget?.productDescription || 'este producto'}". Las imágenes subidas no se borran de la biblioteca de medios. Esta acción no se puede deshacer.`}
        confirmLabel="Sí, eliminar"
        loading={deleteProduct.isPending}
      />

      <ConfirmDialog
        open={returnDialog.isOpen}
        onClose={returnDialog.close}
        onConfirm={confirmReturn}
        title="Reintegrar a la tienda"
        description={`Vas a reintegrar "${returnTarget?.productDescription || 'este producto'}" a la tienda. Se borrarán los datos de la venta y volverá a estar disponible como recibido.`}
        confirmLabel="Reintegrar producto"
        variant="warning"
        loading={returnProductToStore.isPending}
      />

      {videoTarget ? (
        <StoreVideoModal
          product={videoTarget}
          onClose={() => setVideoTarget(null)}
        />
      ) : null}
    </div>
  );
}
