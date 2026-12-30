import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  assignOrderMessenger,
  createCartOrder,
  createOrder,
  fetchMessengerOrders,
  fetchMessengers,
  fetchMyOrders,
  fetchOrders,
  markMessengerOrdersSeen,
  reserveProduct,
  updateMessengerOrderStatus,
  updateMessengerPayment,
  updateOrderStatus,
} from './api';

function useInvalidateOrders() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    queryClient.invalidateQueries({
      queryKey: queryKeys.notifications.mine,
    });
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

export function useMessengerOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.messenger,
    queryFn: fetchMessengerOrders,
    enabled,
    staleTime: 10 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 30 * 1000,
  });
}

export function useMarkMessengerOrdersSeen() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markMessengerOrdersSeen,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.orders.messenger, (current) =>
        current ? { ...current, newCount: 0 } : current,
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.mine,
      });
    },
  });
}

export function useUpdateMessengerOrderStatus() {
  const invalidate = useInvalidateOrders();

  return useMutation({
    mutationFn: updateMessengerOrderStatus,
    onSuccess: invalidate,
  });
}

export function useMessengers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.messengers,
    queryFn: fetchMessengers,
    enabled,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useAssignOrderMessenger() {
  const invalidate = useInvalidateOrders();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: assignOrderMessenger,
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.messengers });
    },
  });
}

export function useUpdateMessengerPayment() {
  const invalidate = useInvalidateOrders();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMessengerPayment,
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.messengers });
    },
  });
}
