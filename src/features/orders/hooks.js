import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  createCartOrder,
  createOrder,
  fetchMyOrders,
  fetchOrders,
  reserveProduct,
  updateOrderStatus,
} from './api';

function useInvalidateOrders() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
  };
}

export function useOrders(filters = {}) {
  return useQuery({
    queryKey: queryKeys.orders.list(filters),
    queryFn: () => fetchOrders(filters),
    staleTime: 30 * 1000,
  });
}

export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.mine,
    queryFn: fetchMyOrders,
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useCreateOrder() {
  const invalidate = useInvalidateOrders();

  return useMutation({
    mutationFn: createOrder,
    onSuccess: invalidate,
  });
}

export function useCreateCartOrder() {
  const invalidate = useInvalidateOrders();

  return useMutation({
    mutationFn: createCartOrder,
    onSuccess: invalidate,
  });
}

export function useReserveProduct() {
  const invalidate = useInvalidateOrders();

  return useMutation({
    mutationFn: reserveProduct,
    onSuccess: invalidate,
  });
}

export function useUpdateOrderStatus() {
  const invalidate = useInvalidateOrders();

  return useMutation({
    mutationFn: updateOrderStatus,
    onSuccess: invalidate,
  });
}
