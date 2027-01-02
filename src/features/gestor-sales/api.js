import { strapiClient } from '@/shared/api/strapiClient';

export async function fetchGestorSaleSettings() {
  const { data } = await strapiClient.get('/api/gestor-sales/settings');
  return {
    commissionPercent: Number(data?.data?.commissionPercent) || 0,
    localDeliveryTax: Number(data?.data?.localDeliveryTax) || 0,
    localFarDeliveryTax: Number(data?.data?.localFarDeliveryTax) || 0,
    farDeliveryTax: Number(data?.data?.farDeliveryTax) || 0,
  };
}

export async function createGestorSale(payload) {
  const { data } = await strapiClient.post('/api/gestor-sales', {
    data: payload,
  });
  return data?.data ?? null;
}

export async function createManualGestorSale(payload) {
  const { data } = await strapiClient.post('/api/gestor-sales/manual', {
    data: payload,
  });
  return data?.data ?? null;
}

export async function fetchMyGestorSales() {
  const { data } = await strapiClient.get('/api/gestor-sales/mine');
  return {
    sales: data?.data ?? [],
    commissionPercent: Number(data?.meta?.commissionPercent) || 0,
  };
}

export async function cancelGestorSale(documentId) {
  const { data } = await strapiClient.put(
    `/api/gestor-sales/${documentId}/cancel`,
    { data: {} },
  );
  return data?.data ?? null;
}

export async function fetchAdminGestorSales(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.gestorDocumentId) {
    params.gestorDocumentId = filters.gestorDocumentId;
  }
  const { data } = await strapiClient.get('/api/gestor-sales', {
    params: Object.keys(params).length > 0 ? params : undefined,
  });
  return {
    sales: data?.data ?? [],
    commissionPercent: Number(data?.meta?.commissionPercent) || 0,
  };
}

export async function closeGestorSale({ documentId, ...payload }) {
  const { data } = await strapiClient.put(
    `/api/gestor-sales/${documentId}/close`,
    { data: payload },
  );
  return data?.data ?? null;
}

export async function acceptGestorSale({ documentId, ...payload }) {
  const { data } = await strapiClient.put(
    `/api/gestor-sales/${documentId}/accept`,
    { data: payload },
  );
  return data?.data ?? null;
}

export async function rejectGestorSale({ documentId, reason = '' }) {
  const { data } = await strapiClient.put(
    `/api/gestor-sales/${documentId}/reject`,
    { data: { reason } },
  );
  return data?.data ?? null;
}

export async function deleteGestorSale(documentId) {
  const { data } = await strapiClient.delete(
    `/api/gestor-sales/${documentId}`,
  );
  return data?.data ?? null;
}

export async function fetchMyGestorPayments() {
  const { data } = await strapiClient.get('/api/gestor-payments/mine');
  return data?.data ?? [];
}

export async function createGestorPaymentRequest({
  saleDocumentIds = [],
  note = '',
}) {
  const { data } = await strapiClient.post('/api/gestor-payments', {
    data: { saleDocumentIds, note },
  });
  return data?.data ?? null;
}

export async function cancelGestorPaymentRequest(documentId) {
  const { data } = await strapiClient.put(
    `/api/gestor-payments/${documentId}/cancel`,
    { data: {} },
  );
  return data?.data ?? null;
}

export async function fetchAdminGestorPayments(filters = {}) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.gestorDocumentId) {
    params.gestorDocumentId = filters.gestorDocumentId;
  }
  if (filters.monthKey) params.monthKey = filters.monthKey;
  const { data } = await strapiClient.get('/api/gestor-payments', {
    params: Object.keys(params).length > 0 ? params : undefined,
  });
  return data?.data ?? [];
}

export async function closeGestorPayment({ documentId, method, note }) {
  const { data } = await strapiClient.put(
    `/api/gestor-payments/${documentId}/close`,
    { data: { method, note } },
  );
  return data?.data ?? null;
}

export async function cancelAdminGestorPayment(documentId) {
  const { data } = await strapiClient.put(
    `/api/gestor-payments/${documentId}/cancel`,
    { data: {} },
  );
  return data?.data ?? null;
}

export async function createMonthlyGestorPayment(payload) {
  const { data } = await strapiClient.post('/api/gestor-payments/monthly', {
    data: payload,
  });
  return data?.data ?? null;
}
