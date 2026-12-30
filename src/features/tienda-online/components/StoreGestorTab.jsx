import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import Modal from '@/shared/components/ui/Modal';
import Select from '@/shared/components/ui/Select';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useGestorClients } from '@/features/clientes/hooks';
import {
  useMyGestorProducts,
  useReleaseGestorProduct,
  useReserveGestorProduct,
} from '@/features/orders/hooks';
import ClientAssociationFields from '@/features/orders/components/ClientAssociationFields';
import GestorBoard from '@/features/orders/components/GestorBoard';

const HOUR_OPTIONS = [
  { value: '24', label: '24 horas' },
  { value: '48', label: '48 horas' },
  { value: '72', label: '72 horas' },
];

const EMPTY_CLIENT = {
  clientDocumentId: '',
  clientName: '',
  clientPhone: '',
};

export default function StoreGestorTab() {
  const authUser = useAuthStore((state) => state.user);
  const productsQuery = useMyGestorProducts(true);
  const clientsQuery = useGestorClients(true);
  const reserveProduct = useReserveGestorProduct();
  const releaseProduct = useReleaseGestorProduct();
  const [reserveTarget, setReserveTarget] = useState(null);
  const [releaseTarget, setReleaseTarget] = useState(null);
  const [clientForm, setClientForm] = useState(EMPTY_CLIENT);
  const [hours, setHours] = useState('24');
  const [error, setError] = useState('');

  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );
  const clients = clientsQuery.data ?? [];
  const gestorName =
    authUser?.clientName || authUser?.username || authUser?.email || '';

  const activeCount = useMemo(
    () => products.filter((product) => product.status !== 'Vendido').length,
    [products],
  );

  const openReserve = (product) => {
    const reservation = product.reservation;
    setReserveTarget(product);
    setHours('24');
    setError('');
    if (reservation) {
      setClientForm({
        clientDocumentId: reservation.clientDocumentId || '',
        clientName: reservation.clientName || '',
        clientPhone: reservation.clientPhone || '',
      });
    } else {
      setClientForm(EMPTY_CLIENT);
    }
  };

  const closeReserve = () => {
    if (reserveProduct.isPending) return;
    setReserveTarget(null);
    setError('');
  };

  const handleReserve = async () => {
    if (!reserveTarget) return;
    const phoneDigits = String(clientForm.clientPhone || '').replace(/\D/g, '');
    if (clientForm.clientName.trim().length < 2 && phoneDigits.length < 6) {
      setError('Selecciona un cliente o escribe su nombre y teléfono');
      return;
    }

    setError('');
    try {
      await reserveProduct.mutateAsync({
        documentId: reserveTarget.documentId || reserveTarget.id,
        clientDocumentId: clientForm.clientDocumentId,
        clientName: clientForm.clientName.trim(),
        clientPhone: clientForm.clientPhone.trim(),
        hours: Number(hours) || 24,
      });
      toast.success('Producto reservado para el cliente');
      setReserveTarget(null);
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        'No se pudo reservar el producto',
      );
      setError(message);
      toast.error(message);
    }
  };

  const handleRelease = async () => {
    if (!releaseTarget) return;
    try {
      await releaseProduct.mutateAsync(releaseTarget.documentId || releaseTarget.id);
      toast.success('Reserva liberada');
      setReleaseTarget(null);
    } catch (requestError) {
      toast.error(
        getApiErrorMessage(requestError, 'No se pudo liberar la reserva'),
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">Mi gestoría</h1>
          <p className="text-xs text-store-ink-muted">
            Productos asignados, reservas y ventas registradas
          </p>
        </div>
        <Badge variant="percent">
          {activeCount} activo{activeCount === 1 ? '' : 's'}
        </Badge>
      </div>

      <GestorBoard
        products={products}
        loading={productsQuery.isLoading}
        error={productsQuery.isError ? productsQuery.error : null}
        onRetry={() => productsQuery.refetch()}
        onRefresh={() => productsQuery.refetch()}
        refreshing={productsQuery.isFetching}
        onReserve={openReserve}
        onRelease={setReleaseTarget}
        releasingId={
          releaseProduct.isPending ? releaseProduct.variables : null
        }
        gestorName={gestorName}
      />

      <Modal
        open={Boolean(reserveTarget)}
        onClose={closeReserve}
        title="Reservar para cliente"
        description={reserveTarget?.description || ''}
        size="sm"
        variant="light"
        closeOnBackdrop={!reserveProduct.isPending}
        footer={
          <>
            <Button
              variant="secondary-light"
              onClick={closeReserve}
              disabled={reserveProduct.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleReserve}
              loading={reserveProduct.isPending}
            >
              Guardar reserva
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-2xl bg-store-soft px-3 py-2.5 text-[11px] text-store-ink-muted">
            Precio fijo:{' '}
            <strong className="text-store-ink">
              {reserveTarget ? formatCup(reserveTarget.sellPrice) : ''}
            </strong>
            . Puedes reservarlo para un cliente mientras gestionas la venta.
          </div>

          <ClientAssociationFields
            clients={clients}
            value={clientForm}
            variant="light"
            onChange={(patch) => {
              setClientForm((current) => ({ ...current, ...patch }));
              setError('');
            }}
          />

          <Select
            label="Tiempo de reserva"
            variant="light"
            options={HOUR_OPTIONS}
            value={hours}
            onChange={(event) => setHours(event.target.value)}
          />

          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(releaseTarget)}
        onClose={() => {
          if (!releaseProduct.isPending) setReleaseTarget(null);
        }}
        onConfirm={handleRelease}
        title="Liberar reserva"
        description={
          releaseTarget
            ? `Se quitará la reserva del producto "${releaseTarget.description}". Seguirá asignado a tu gestoría.`
            : ''
        }
        confirmLabel="Sí, liberar"
        loading={releaseProduct.isPending}
      />
    </div>
  );
}
