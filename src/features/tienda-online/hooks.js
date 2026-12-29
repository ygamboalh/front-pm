import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cancelOrderItem, cancelStoreRequest, fetchStorefront, fetchStoreHistory } from './api';
import {
  readStorefrontSnapshot,
  scheduleStorefrontImagePrefetch,
  writeStorefrontSnapshot,
} from './offline';

const STOREFRONT_SNAPSHOT_QUERY_KEY = ['storefront-offline-snapshot'];

export function useStorefront() {
  const isOnline = useOnlineStatus();

  const snapshotQuery = useQuery({
    queryKey: STOREFRONT_SNAPSHOT_QUERY_KEY,
    queryFn: readStorefrontSnapshot,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  const networkQuery = useQuery({
    queryKey: queryKeys.storefront.all,
    queryFn: async () => {
      const data = await fetchStorefront();
      await writeStorefrontSnapshot(data);
      scheduleStorefrontImagePrefetch(data);
      return data;
    },
    staleTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const refetchNetwork = networkQuery.refetch;
  const wasOfflineRef = useRef(!isOnline);

  useEffect(() => {
    if (isOnline && wasOfflineRef.current) {
      refetchNetwork();
    }
    wasOfflineRef.current = !isOnline;
  }, [isOnline, refetchNetwork]);

  const cached = snapshotQuery.data;
  const data = networkQuery.data ?? cached?.data ?? null;
  const lastUpdated = networkQuery.dataUpdatedAt
    ? new Date(networkQuery.dataUpdatedAt).toISOString()
    : cached?.savedAt ?? null;
  const isUsingCache = !networkQuery.data && Boolean(cached?.data);
  const isLoading =
    !data && (networkQuery.isLoading || snapshotQuery.isLoading);
  const isError =
    !data && !isLoading && (networkQuery.isError || !isOnline);
  const isStale = Boolean(data) && (!isOnline || networkQuery.isError);

  return {
    data,
    isLoading,
    isError,
    isFetching: networkQuery.isFetching,
    isOffline: !isOnline,
    isStale,
    isUsingCache,
    lastUpdated,
    error: networkQuery.error,
    refetch: refetchNetwork,
  };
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
