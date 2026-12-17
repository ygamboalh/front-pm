import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { cancelOrderItem, cancelStoreRequest, fetchStorefront, fetchStoreHistory } from './api';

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
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useCancelOrderItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelOrderItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.clients.history });
    },
  });
}

export function useCancelStoreRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelStoreRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.clients.history });
    },
  });
}
