import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TbAddressBook,
  TbAlertTriangle,
  TbCalendar,
  TbDatabase,
  TbEye,
  TbMail,
  TbPencil,
  TbPhone,
  TbSearch,
  TbShoppingBag,
  TbStar,
  TbTrash,
  TbUpload,
  TbUsers,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Card, { CardHeader } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import Input from '@/shared/components/ui/Input';
import Pagination from '@/shared/components/ui/Pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/shared/components/ui/Table';
import { formatCup, formatDate, formatNumber, getInitials } from '@/shared/lib/formatters';
import { deliveredStatusVariant } from '@/shared/lib/status';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { resolveStoreImage } from '@/features/tienda-online/api';
import { clientKey, parseVcf } from '../utils/vcard';
import { useClients, useDeleteClient } from '../hooks';
import ClientDetailModal from '../components/ClientDetailModal';
import ClientFormModal from '../components/ClientFormModal';

const STORAGE_KEY = 'pm-clientes-preview-v1';
const PAGE_SIZE = 12;
const COLUMNS = 8;

function loadClients() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function mapDbClient(user) {
  const notes = [
    user.category ? `Categoría: ${user.category}` : '',
    Number(user.totalPurchases) > 0
      ? `${formatNumber(user.totalPurchases)} compras`
      : '',
    Number(user.earnedPoints) > 0
      ? `${formatNumber(user.earnedPoints)} puntos`
      : '',
    user.blocked ? 'Bloqueado' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    id: `db-${user.id}`,
    documentId: user.id,
    role: user.role || '',
    name: user.name || user.username || user.email || 'Usuario',
    username: user.username || '',
    organization: '',
    phone: user.phone || '',
    phones: user.phone ? [user.phone] : [],
    email: user.email || '',
    emails: user.email ? [user.email] : [],
    address: '',
    notes,
    category: user.category || '',
    birthday: '',
    origin: 'database',
    createdAt: user.registerDate || user.createdAt || null,
    registerDate: user.registerDate || user.createdAt || null,
    avatar: user.avatar || '',
    totalPurchases: Number(user.totalPurchases) || 0,
    earnedPoints: Number(user.earnedPoints) || 0,
    firstDiscount: Number(user.firstDiscount) || 0,
    bronceDiscount: Number(user.bronceDiscount) || 0,
    silverDiscount: Number(user.silverDiscount) || 0,
    goldDiscount: Number(user.goldDiscount) || 0,
    referalCode: user.referalCode || '',
    givenReferalCode: user.givenReferalCode || '',
    referredCount: Number(user.referredCount) || 0,
    blocked: Boolean(user.blocked),
    confirmed: Boolean(user.confirmed),
    ordersCount: Number(user.ordersCount) || 0,
    deliveredOrders: Number(user.deliveredOrders) || 0,
    pendingOrders: Number(user.pendingOrders) || 0,
    totalSpent: Number(user.totalSpent) || 0,
    totalDiscount: Number(user.totalDiscount) || 0,
    lastOrderAt: user.lastOrderAt || null,
    lastDeliveredAt: user.lastDeliveredAt || null,
    recentOrders: Array.isArray(user.recentOrders) ? user.recentOrders : [],
    encargosCount: Number(user.encargosCount) || 0,
    deliveredEncargos: Number(user.deliveredEncargos) || 0,
    pendingEncargos: Number(user.pendingEncargos) || 0,
    lastEncargoAt: user.lastEncargoAt || null,
    recentEncargos: Array.isArray(user.recentEncargos)
      ? user.recentEncargos
      : [],
  };
}

function HeaderStat({ icon: Icon, label, value, hint, tone = 'text-brand-300' }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-hover ${tone}`}
      >
        <Icon size={22} aria-hidden="true" />
      </span>
      <div className="flex h-10 min-w-0 flex-col justify-center gap-0.5 overflow-hidden">
        <p className="text-sm font-semibold leading-none tabular-nums text-ink">
          {value}
        </p>
        <p className="truncate text-[9px] leading-none text-ink-faint">{label}</p>
        {hint ? (
          <p className="truncate text-[8px] leading-none text-ink-faint">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

function ClientAvatar({ name, src, size = 'h-9 w-9' }) {
  const image = resolveStoreImage(src);

  if (image) {
    return (
      <img
        src={image}
        alt={name || 'Cliente'}
        className={`${size} shrink-0 rounded-full object-cover ring-1 ring-line`}
      />
    );
  }

  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-[11px] font-semibold text-brand-200`}
    >
      {getInitials(name) || '?'}
    </span>
  );
}

function categoryVariant(value) {
  const category = String(value || '').toLowerCase();

  if (category.includes('oro')) return 'price';
  if (category.includes('plata')) return 'percent';
  if (category.includes('bronce')) return 'brand';

  return 'neutral';
}

export default function ClientesPage() {
  const [clients, setClients] = useState(loadClients);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [editingClient, setEditingClient] = useState(null);
  const [clientFormOpen, setClientFormOpen] = useState(false);
  const fileInputRef = useRef(null);

  const clientsQuery = useClients();
  const deleteClient = useDeleteClient();
  const term = search.trim().toLowerCase();

  const dbClients = useMemo(
    () => (clientsQuery.data ?? []).map(mapDbClient),
    [clientsQuery.data],
  );

  const dbStats = useMemo(
    () =>
      dbClients.reduce(
        (acc, client) => ({
          purchases: acc.purchases + client.totalPurchases,
          orders: acc.orders + client.ordersCount,
          points: acc.points + client.earnedPoints,
          spent: acc.spent + client.totalSpent,
        }),
        { purchases: 0, orders: 0, points: 0, spent: 0 },
      ),
    [dbClients],
  );

  const allClients = useMemo(() => {
    const dbKeys = new Set(dbClients.map(clientKey));
    const imported = clients.filter((client) => !dbKeys.has(clientKey(client)));
    return [...dbClients, ...imported];
  }, [dbClients, clients]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
    } catch {
      // Si el navegador bloquea el almacenamiento, la lista sigue en memoria.
    }
  }, [clients]);

  const filtered = useMemo(() => {
    if (!term) return allClients;

    return allClients.filter((client) =>
      [
        client.name,
        client.organization,
        client.phone,
        client.email,
        client.address,
        client.notes,
        client.category,
        client.birthday,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [allClients, term]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const withPhone = allClients.filter((client) => client.phone).length;

  useEffect(() => {
    setPage(1);
  }, [term, allClients.length]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseVcf(text);

      if (parsed.length === 0) {
        toast.error('El archivo no contiene contactos que se puedan importar');
        return;
      }

      const existing = new Set(allClients.map(clientKey));
      const imported = [];
      let duplicates = 0;

      for (const contact of parsed) {
        const key = clientKey(contact);
        if (existing.has(key)) {
          duplicates += 1;
          continue;
        }
        existing.add(key);
        imported.push({
          ...contact,
          id: makeId(),
          origin: 'android',
          createdAt: new Date().toISOString(),
        });
      }

      if (imported.length === 0) {
        toast.error(
          `Los ${formatNumber(parsed.length)} contactos del archivo ya están en la lista`,
        );
        return;
      }

      setClients((current) => [...current, ...imported]);

      const message = `${formatNumber(imported.length)} ${
        imported.length === 1 ? 'contacto importado' : 'contactos importados'
      }`;
      toast.success(
        duplicates > 0
          ? `${message} · ${formatNumber(duplicates)} duplicados omitidos`
          : message,
      );
    } catch {
      toast.error('No se pudo leer el archivo. Debe ser un .vcf exportado de Contactos.');
    }
  };

  const openEditClient = (client) => {
    if (!client?.documentId) return;
    setDetailClient(null);
    setEditingClient(client);
    setClientFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;

    if (pendingDelete.type === 'all') {
      setClients([]);
      toast.success('Contactos importados eliminados');
      setPendingDelete(null);
      return;
    }

    if (pendingDelete.type === 'client') {
      try {
        await deleteClient.mutateAsync(pendingDelete.client.documentId);
        toast.success('Cliente eliminado');
        if (detailClient?.documentId === pendingDelete.client.documentId) {
          setDetailClient(null);
        }
        setPendingDelete(null);
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'No se pudo eliminar el cliente'));
      }
      return;
    }

    setClients((current) =>
      current.filter((client) => client.id !== pendingDelete.client.id),
    );
    toast.success('Contacto eliminado de la lista');
    setPendingDelete(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catálogo"
        description="Usuarios registrados en la base de datos y contactos importados desde tu teléfono."
        actions={
          <Button onClick={openFilePicker}>
            <TbUpload size={24} /> Importar contactos
          </Button>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".vcf,.vcard,text/vcard,text/x-vcard"
        onChange={handleFile}
        className="hidden"
        aria-label="Importar archivo de contactos"
      />

      <Card>
        <CardHeader
          title="Directorio de clientes"
          description={
            clientsQuery.isLoading
              ? 'Cargando usuarios de la base de datos…'
              : `${formatNumber(filtered.length)} de ${formatNumber(
                  allClients.length,
                )} contactos`
          }
          actions={
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-x-5 gap-y-3">
              <div className="w-full max-w-sm sm:w-72">
                <Input
                  icon={TbSearch}
                  placeholder="Buscar por nombre, teléfono, correo, categoría o dirección"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Buscar clientes"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <HeaderStat
                  icon={TbUsers}
                  label="Clientes registrados"
                  value={formatNumber(allClients.length)}
                />
                <HeaderStat
                  icon={TbPhone}
                  label="Con teléfono"
                  value={formatNumber(withPhone)}
                  tone="text-gain"
                />
                <HeaderStat
                  icon={TbShoppingBag}
                  label="Compras registradas"
                  value={formatNumber(dbStats.purchases)}
                  hint={`${formatNumber(dbStats.orders)} pedidos`}
                  tone="text-price"
                />
                <HeaderStat
                  icon={TbStar}
                  label="Puntos acumulados"
                  value={formatNumber(dbStats.points)}
                  tone="text-percent"
                />
                <HeaderStat
                  icon={TbCalendar}
                  label="Gasto de clientes"
                  value={formatCup(dbStats.spent)}
                  tone="text-gain"
                />
              </div>
              {clients.length > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPendingDelete({ type: 'all' })}
                >
                  Vaciar importados
                </Button>
              ) : null}
            </div>
          }
        />

        {clientsQuery.isError ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-danger/20 bg-danger/5 px-5 py-3 text-xs text-danger">
            <TbAlertTriangle size={17} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              No se pudieron cargar los usuarios de la base de datos.
            </span>
            <Button size="sm" variant="secondary" onClick={() => clientsQuery.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : null}

        <Table className="[&_td]:py-1 [&_th]:py-2.5">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Cliente</TableHeaderCell>
              <TableHeaderCell>Contacto</TableHeaderCell>
              <TableHeaderCell>Compras</TableHeaderCell>
              <TableHeaderCell>Última compra</TableHeaderCell>
              <TableHeaderCell>Encargos</TableHeaderCell>
              <TableHeaderCell>Registro y referidos</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell align="right">Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {clientsQuery.isLoading && allClients.length === 0 ? (
              <TableEmpty
                colSpan={COLUMNS}
                icon={TbDatabase}
                title="Cargando usuarios…"
                description="Consultando los clientes registrados en la base de datos."
              />
            ) : allClients.length === 0 ? (
              <TableEmpty
                colSpan={COLUMNS}
                icon={TbAddressBook}
                title="Todavía no hay clientes"
                description="Los usuarios registrados en la base de datos aparecerán aquí automáticamente. También puedes importar el archivo .vcf exportado desde Contactos en tu Android."
              >
                <Button onClick={openFilePicker}>
                  <TbUpload size={22} /> Importar contactos
                </Button>
              </TableEmpty>
            ) : visible.length === 0 ? (
              <TableEmpty
                colSpan={COLUMNS}
                icon={TbSearch}
                title="Sin resultados"
                description="Prueba con otro nombre, teléfono o correo."
              >
                <Button variant="secondary" onClick={() => setSearch('')}>
                  Quitar búsqueda
                </Button>
              </TableEmpty>
            ) : (
              visible.map((client) => {
                const isDatabase = client.origin === 'database';
                const canManage = isDatabase && client.role === 'client';
                const lastOrder = client.recentOrders?.[0] ?? null;
                const stateLabel = client.blocked
                  ? 'Bloqueado'
                  : client.confirmed
                    ? 'Activo'
                    : 'Sin confirmar';

                return (
                  <TableRow
                    key={client.id}
                    className="h-[58px] cursor-pointer hover:bg-brand-500/[0.04]"
                    onClick={() => setDetailClient(client)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <ClientAvatar
                          name={client.name}
                          src={client.avatar}
                          size="h-12 w-12"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="max-w-[170px] truncate text-[12px] font-semibold leading-tight text-ink">
                              {client.name || 'Sin nombre'}
                            </p>
                            {client.category ? (
                              <Badge
                                variant={categoryVariant(client.category)}
                                className="shrink-0 !px-1.5 !py-0 !text-[8px]"
                              >
                                {client.category}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="max-w-[220px] truncate text-[9px] leading-tight text-ink-faint">
                            {client.username
                              ? `@${client.username}`
                              : client.organization || 'Contacto importado'}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-soft">
                          <TbPhone size={13} className="text-gain" aria-hidden="true" />
                          {client.phone || '—'}
                        </p>
                        <p className="inline-flex max-w-[190px] items-center gap-1.5 truncate text-[10px] text-ink-muted">
                          <TbMail size={13} className="shrink-0 text-brand-300" aria-hidden="true" />
                          <span className="truncate">{client.email || '—'}</span>
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      {isDatabase ? (
                        <div className="space-y-0.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="success"
                              className="!px-1.5 !py-0 !text-[8px]"
                            >
                              {formatNumber(client.totalPurchases)} compras
                            </Badge>
                            <span className="text-[11px] font-semibold tabular-nums text-price">
                              {formatCup(client.totalSpent)}
                            </span>
                          </div>
                          <p className="text-[9px] text-ink-faint">
                            {client.lastOrderAt
                              ? `Última: ${formatDate(client.lastOrderAt)}`
                              : 'Sin compras'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {lastOrder ? (
                        <div className="max-w-[190px] space-y-0.5">
                          <p className="truncate text-[11px] font-medium leading-tight text-ink">
                            {lastOrder.productName}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] text-ink-muted">
                              {formatDate(lastOrder.createdAt)}
                            </span>
                            <Badge
                              variant={deliveredStatusVariant(lastOrder.status)}
                              className="!px-1.5 !py-0 !text-[8px]"
                            >
                              {lastOrder.status}
                            </Badge>
                          </div>
                        </div>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {isDatabase ? (
                        <div className="space-y-0.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={client.pendingEncargos > 0 ? 'warning' : 'neutral'}
                              className="!px-1.5 !py-0 !text-[8px]"
                            >
                              {formatNumber(client.encargosCount)} encargos
                            </Badge>
                            {client.pendingEncargos > 0 ? (
                              <span className="text-[9px] font-medium text-price">
                                {formatNumber(client.pendingEncargos)} pend.
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[9px] text-ink-faint">
                            {client.lastEncargoAt
                              ? `Último: ${formatDate(client.lastEncargoAt)}`
                              : 'Sin encargos'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="space-y-0.5 whitespace-nowrap">
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-ink-soft">
                          <TbCalendar size={12} className="text-percent" aria-hidden="true" />
                          {client.registerDate ? formatDate(client.registerDate) : '—'}
                        </p>
                        <p className="max-w-[160px] truncate text-[9px] text-ink-faint">
                          {isDatabase
                            ? `${formatNumber(client.referredCount)} referidos · ${client.givenReferalCode || 'Sin código'}`
                            : 'Contacto Android'}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            isDatabase
                              ? client.blocked
                                ? 'danger'
                                : 'success'
                              : 'neutral'
                          }
                          className="!px-1.5 !py-0 !text-[8px]"
                        >
                          {isDatabase ? stateLabel : 'Android'}
                        </Badge>
                        <span className="flex items-center gap-0.5 text-[9px] text-ink-faint">
                          <TbStar size={10} className="text-brand-300" aria-hidden="true" />
                          {isDatabase ? `${formatNumber(client.earnedPoints)} pts` : 'Contacto'}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell align="right">
                      <div className="flex justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setDetailClient(client);
                          }}
                          aria-label={`Ver ficha de ${client.name || 'cliente'}`}
                          title="Ver ficha completa"
                          className="rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft"
                        >
                          <TbEye size={17} />
                        </button>
                        {canManage ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openEditClient(client);
                            }}
                            aria-label={`Editar cliente ${client.name || ''}`.trim()}
                            title="Editar cliente"
                            className="rounded-md p-1.5 text-ink-faint transition hover:bg-surface-hover hover:text-ink-soft"
                          >
                            <TbPencil size={17} />
                          </button>
                        ) : null}
                        {!isDatabase || canManage ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setPendingDelete({
                                type: isDatabase ? 'client' : 'one',
                                client,
                              });
                            }}
                            aria-label={
                              isDatabase
                                ? `Eliminar cliente ${client.name || ''}`.trim()
                                : `Eliminar ${client.name || 'contacto'} de la lista`
                            }
                            title={
                              isDatabase
                                ? 'Eliminar cliente'
                                : 'Eliminar de la lista'
                            }
                            className="rounded-md p-1.5 text-ink-faint transition hover:bg-danger/10 hover:text-danger"
                          >
                            <TbTrash size={17} />
                          </button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {filtered.length > 0 ? (
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={setPage}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            itemLabel="clientes"
          />
        ) : null}
      </Card>

      <ClientDetailModal
        open={Boolean(detailClient)}
        onClose={() => setDetailClient(null)}
        client={detailClient}
        onEdit={
          detailClient?.origin === 'database' && detailClient?.role === 'client'
            ? () => openEditClient(detailClient)
            : undefined
        }
      />

      <ClientFormModal
        open={clientFormOpen}
        onClose={() => {
          setClientFormOpen(false);
          setEditingClient(null);
        }}
        client={editingClient}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => {
          if (!deleteClient.isPending) setPendingDelete(null);
        }}
        onConfirm={confirmDelete}
        title={
          pendingDelete?.type === 'all'
            ? 'Vaciar contactos importados'
            : pendingDelete?.type === 'client'
              ? 'Eliminar cliente'
              : 'Eliminar contacto'
        }
        description={
          pendingDelete?.type === 'all'
            ? 'Se quitarán los contactos importados de esta vista previa. Los usuarios registrados en la base de datos no se modifican.'
            : pendingDelete?.type === 'client'
              ? `Vas a eliminar la cuenta de "${
                  pendingDelete?.client?.name || 'este cliente'
                }". Sus pedidos y encargos históricos se conservarán. Esta acción no se puede deshacer.`
              : `Vas a quitar a "${
                  pendingDelete?.client?.name || 'este contacto'
                }" de los contactos importados. Esta acción solo afecta a este navegador.`
        }
        confirmLabel={
          pendingDelete?.type === 'all'
            ? 'Sí, vaciar'
            : pendingDelete?.type === 'client'
              ? 'Sí, eliminar cliente'
              : 'Sí, eliminar'
        }
        loading={pendingDelete?.type === 'client' && deleteClient.isPending}
      />
    </div>
  );
}
