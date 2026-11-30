import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { fetchClients } from './api';

export function useClients() {
  return useQuery({
    queryKey: queryKeys.clients.all,
    queryFn: fetchClients,
    staleTime: 60 * 1000,
  });
}
