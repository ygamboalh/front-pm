import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { formatCup } from '@/shared/lib/formatters';
import {
  useMarkMessengerOrdersSeen,
  useMessengerOrders,
  useUpdateMessengerOrderStatus,
} from '@/features/orders/hooks';
import MessengerOrdersBoard from '@/features/orders/components/MessengerOrdersBoard';

export default function StoreMessengerTab() {
  const ordersQuery = useMessengerOrders(true);
  const markSeen = useMarkMessengerOrdersSeen();
  const updateStatus = useUpdateMessengerOrderStatus();
  const [confirmOrder, setConfirmOrder] = useState(null);

  const orders = ordersQuery.data?.orders ?? [];
  const newCount = Number(ordersQuery.data?.newCount) || 0;

  useEffect(() => {
    if (newCount <= 0) return;
    markSeen.mutate();
    // El conteo cambia a 0 al completar la mutación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newCount]);

  const confirmDeliver = async () => {
    if (!confirmOrder) return;

    try {
      await updateStatus.mutateAsync({
        documentId: confirmOrder.id,
        status: 'Entregada',
      });
      toast.success('Pedido marcado como entregado');
      setConfirmOrder(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No se pudo marcar el pedido como entregado'),
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-store-ink">
            Pedidos asignados
          </h1>
          <p className="text-xs text-store-ink-muted">
            Tus entregas, ganancias y por cobrar
          </p>
        </div>
        <Badge variant={newCount > 0 ? 'warning-light' : 'success-light'}>
          {newCount > 0 ? `${newCount} nuevo${newCount === 1 ? '' : 's'}` : 'Al día'}
        </Badge>
      </div>

      <MessengerOrdersBoard
        orders={orders}
        loading={ordersQuery.isLoading}
        error={ordersQuery.isError ? ordersQuery.error : null}
        onRetry={() => ordersQuery.refetch()}
        onRefresh={() => ordersQuery.refetch()}
        refreshing={ordersQuery.isFetching}
        onDeliver={setConfirmOrder}
        deliveringId={
          updateStatus.isPending
            ? updateStatus.variables?.documentId
            : null
        }
      />

      <ConfirmDialog
        open={Boolean(confirmOrder)}
        onClose={() => {
          if (!updateStatus.isPending) setConfirmOrder(null);
        }}
        onConfirm={confirmDeliver}
        title="Marcar como entregada"
        description={
          confirmOrder
            ? `Vas a marcar como entregada el pedido ${confirmOrder.code} de ${
                confirmOrder.clientName || 'el cliente'
              }. El administrador registrará la venta y tu tarifa de ${formatCup(
                confirmOrder.messengerFee,
              )} quedará por cobrar.`
            : ''
        }
        confirmLabel="Sí, entregar"
        variant="primary"
        loading={updateStatus.isPending}
      />
    </div>
  );
}
