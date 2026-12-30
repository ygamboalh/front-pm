import { strapiClient } from '@/shared/api/strapiClient';

export async function fetchClients() {
  const { data } = await strapiClient.get('/api/clients');
  return Array.isArray(data?.data) ? data.data : [];
}

export async function fetchGestorClients() {
  const { data } = await strapiClient.get('/api/clients/gestor/list');
  return Array.isArray(data?.data) ? data.data : [];
}

export async function updateClient({ documentId, values }) {
  const { data } = await strapiClient.put(`/api/clients/${documentId}`, {
    data: values,
  });

  return data?.data ?? null;
}

export async function deleteClient(documentId) {
  const { data } = await strapiClient.delete(`/api/clients/${documentId}`);
  return data?.data ?? null;
}
