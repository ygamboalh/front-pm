import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  assignOrderMessenger,
  closeOrderSale,
  createCartOrder,
  createManualOrder,
  createOrder,
  createStaff,
  deleteOrder,
  fetchAdminGestorProducts,
  fetchGestores,
  fetchMessengerOrders,
  fetchMessengers,
  fetchMyGestorProducts,
  fetchMyOrders,
  fetchOrders,
  markMessengerOrdersSeen,
  registerGestorSale,
  releaseGestorProduct,
  reserveGestorProduct,
  reserveProduct,
  updateMessengerOrderStatus,
  updateMessengerPayment,
  updateOrderStatus,
  updateStaff,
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

export function useCreateManualOrder() {
  const invalidate = useInvalidateOrders();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createManualOrder,
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
      queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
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

function useInvalidateOrderSale() {
  const invalidate = useInvalidateOrders();
  const queryClient = useQueryClient();

  return () => {
    invalidate();
    queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
    queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
  };
}

export function useDeleteOrder() {
  const invalidate = useInvalidateOrderSale();

  return useMutation({
    mutationFn: deleteOrder,
    onSuccess: invalidate,
  });
}

export function useCloseOrderSale() {
  const invalidate = useInvalidateOrderSale();

  return useMutation({
    mutationFn: closeOrderSale,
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

function useInvalidateStaff() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.messengers });
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.gestores });
    queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
  };
}

export function useGestores(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.gestores,
    queryFn: fetchGestores,
    enabled,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateStaff() {
  const invalidate = useInvalidateStaff();

  return useMutation({
    mutationFn: createStaff,
    onSuccess: invalidate,
  });
}

export function useUpdateStaff() {
  const invalidate = useInvalidateStaff();

  return useMutation({
    mutationFn: updateStaff,
    onSuccess: invalidate,
  });
}

export function useMyGestorProducts(enabled = true) {
  return useQuery({
    queryKey: queryKeys.products.gestorMine,
    queryFn: fetchMyGestorProducts,
    enabled,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useAdminGestorProducts(gestorDocumentId = '', enabled = true) {
  return useQuery({
    queryKey: queryKeys.products.gestorAdmin(gestorDocumentId),
    queryFn: () => fetchAdminGestorProducts(gestorDocumentId),
    enabled,
    staleTime: 15 * 1000,
  });
}

function useInvalidateGestorProducts() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.gestores });
    queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
  };
}

export function useReserveGestorProduct() {
  const invalidate = useInvalidateGestorProducts();

  return useMutation({
    mutationFn: reserveGestorProduct,
    onSuccess: invalidate,
  });
}

export function useReleaseGestorProduct() {
  const invalidate = useInvalidateGestorProducts();

  return useMutation({
    mutationFn: releaseGestorProduct,
    onSuccess: invalidate,
  });
}

export function useRegisterGestorSale() {
  const invalidate = useInvalidateGestorProducts();

  return useMutation({
    mutationFn: registerGestorSale,
    onSuccess: invalidate,
  });
}
