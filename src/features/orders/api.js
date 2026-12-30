import { strapiClient } from '@/shared/api/strapiClient';

export const ORDER_STATUS_OPTIONS = [
  'Pendiente',
  'Reservado',
  'Confirmada',
  'En camino',
  'Entregada',
  'Cancelada',
];

export const ORDER_DELIVERY_STEPS = [
  'Pendiente',
  'Confirmada',
  'En camino',
  'Entregada',
];

export const ORDER_ACTIONS = {
  Pendiente: ['Confirmada', 'Cancelada'],
  Reservado: ['Cancelada'],
  Confirmada: ['En camino', 'Cancelada'],
  'En camino': ['Entregada', 'Cancelada'],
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

export async function createManualOrder(payload) {
  const { data } = await strapiClient.post('/api/orders/manual', {
    data: payload,
  });
  return data?.data ?? null;
}

export async function createCartOrder({
  items,
  phone,
  deliveryAddress,
  deliveryZone,
  note,
}) {
  const { data } = await strapiClient.post('/api/orders/cart', {
    data: {
      items,
      phone,
      deliveryAddress,
      deliveryZone,
      note: note || '',
    },
  });

  return data?.data ?? null;
}

export async function reserveProduct({
  productDocumentId,
  phone,
  deliveryAddress,
  note,
}) {
  const { data } = await strapiClient.post('/api/orders/reserve', {
    data: {
      productDocumentId,
      phone,
      deliveryAddress,
      note: note || '',
    },
  });

  return data?.data ?? null;
}

export async function fetchOrders({
  status = '',
  messengerDocumentId = '',
} = {}) {
  const params = {};
  if (status) params.status = status;
  if (messengerDocumentId) params.messengerDocumentId = messengerDocumentId;

  const { data } = await strapiClient.get('/api/orders', {
    params: Object.keys(params).length > 0 ? params : undefined,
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

export async function deleteOrder(documentId) {
  const { data } = await strapiClient.delete(`/api/orders/${documentId}`);
  return data?.data ?? null;
}

export async function closeOrderSale(documentId) {
  const { data } = await strapiClient.put(
    `/api/orders/${documentId}/close-sale`,
    { data: {} },
  );
  return data?.data ?? null;
}

export async function fetchMessengerOrders() {
  const { data } = await strapiClient.get('/api/orders/messenger');
  return {
    orders: data?.data ?? [],
    newCount: Number(data?.meta?.newCount) || 0,
  };
}

export async function markMessengerOrdersSeen() {
  const { data } = await strapiClient.post('/api/orders/messenger/seen');
  return data?.data ?? null;
}

export async function updateMessengerOrderStatus({ documentId, status }) {
  const { data } = await strapiClient.put(
    `/api/orders/${documentId}/messenger-status`,
    { data: { status } },
  );
  return data?.data ?? null;
}

export async function fetchMessengers() {
  const { data } = await strapiClient.get('/api/orders/messengers');
  return data?.data ?? [];
}

export async function assignOrderMessenger({
  documentId,
  messengerDocumentId,
  messengerFee,
}) {
  const { data } = await strapiClient.put(
    `/api/orders/${documentId}/assignment`,
    {
      data: {
        messengerDocumentId,
        ...(messengerFee !== undefined ? { messengerFee } : {}),
      },
    },
  );
  return data?.data ?? null;
}

export async function updateMessengerPayment({ documentId, paid }) {
  const { data } = await strapiClient.put(
    `/api/orders/${documentId}/messenger-payment`,
    { data: { paid } },
  );
  return data?.data ?? null;
}

export async function fetchGestores() {
  const { data } = await strapiClient.get('/api/clients/gestores');
  return data?.data ?? [];
}

export async function createStaff(values) {
  const { data } = await strapiClient.post('/api/clients/staff', {
    data: values ?? {},
  });
  return data?.data ?? null;
}

export async function updateStaff({ documentId, values }) {
  const { data } = await strapiClient.put(
    `/api/clients/staff/${documentId}`,
    { data: values },
  );
  return data?.data ?? null;
}

export async function fetchMyGestorProducts() {
  const { data } = await strapiClient.get('/api/products/gestor/mine');
  return data?.data ?? [];
}

export async function fetchAdminGestorProducts(gestorDocumentId = '') {
  const { data } = await strapiClient.get('/api/products/gestor/list', {
    params: gestorDocumentId ? { gestorDocumentId } : undefined,
  });
  return data?.data ?? [];
}

export async function reserveGestorProduct({
  documentId,
  clientDocumentId = '',
  clientName = '',
  clientPhone = '',
  hours = 24,
}) {
  const { data } = await strapiClient.put(
    `/api/products/${documentId}/gestor/reserve`,
    {
      data: {
        clientDocumentId,
        clientName,
        clientPhone,
        hours,
      },
    },
  );
  return data?.data ?? null;
}

export async function releaseGestorProduct(documentId) {
  const { data } = await strapiClient.put(
    `/api/products/${documentId}/gestor/release`,
    { data: {} },
  );
  return data?.data ?? null;
}

export async function registerGestorSale({
  documentId,
  clientDocumentId = '',
  clientName = '',
  clientPhone = '',
}) {
  const { data } = await strapiClient.put(
    `/api/products/${documentId}/gestor/sale`,
    {
      data: {
        clientDocumentId,
        clientName,
        clientPhone,
      },
    },
  );
  return data?.data ?? null;
}
