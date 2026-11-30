import { strapiClient } from '@/shared/api/strapiClient';

export async function fetchClients() {
  const { data } = await strapiClient.get('/api/clients');
  return Array.isArray(data?.data) ? data.data : [];
}
