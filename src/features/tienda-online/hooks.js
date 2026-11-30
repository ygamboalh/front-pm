import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { fetchStorefront, fetchStoreHistory } from './api';

export function useStorefront() {
  return useQuery({
    queryKey: queryKeys.storefront.all,
    queryFn: fetchStorefront,
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useStoreHistory(enabled = true) {
  return useQuery({
    queryKey: queryKeys.clients.history,
    queryFn: fetchStoreHistory,
    enabled,
    staleTime: 30 * 1000,
  });
}
