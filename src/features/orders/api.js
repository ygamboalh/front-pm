import { strapiClient } from '@/shared/api/strapiClient';

export const ORDER_STATUS_OPTIONS = [
  'Pendiente',
  'Confirmada',
  'Entregada',
  'Cancelada',
];

export const ORDER_ACTIONS = {
  Pendiente: ['Confirmada', 'Entregada', 'Cancelada'],
  Confirmada: ['Entregada', 'Cancelada'],
  Entregada: [],
  Cancelada: [],
};

export async function createOrder({
  productDocumentId,
  phone,
  deliveryAddress,
  note,
}) {
  const { data } = await strapiClient.post('/api/orders', {
    data: {
      productDocumentId,
      phone,
      deliveryAddress,
      note: note || '',
    },
  });

  return data?.data ?? null;
}

export async function fetchOrders({ status = '' } = {}) {
  const { data } = await strapiClient.get('/api/orders', {
    params: status ? { status } : undefined,
  });

  return data?.data ?? [];
}

export async function fetchMyOrders() {
  const { data } = await strapiClient.get('/api/orders/mine');
  return data?.data ?? [];
}

export async function updateOrderStatus({ documentId, status }) {
  const { data } = await strapiClient.put(
    `/api/orders/${documentId}/status`,
    { data: { status } },
  );

  return data?.data ?? null;
}
