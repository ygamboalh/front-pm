import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  acceptGestorSale,
  cancelAdminGestorPayment,
  cancelGestorPaymentRequest,
  cancelGestorSale,
  closeGestorPayment,
  closeGestorSale,
  createGestorPaymentRequest,
  createGestorSale,
  createManualGestorSale,
  createMonthlyGestorPayment,
  deleteGestorSale,
  fetchAdminGestorPayments,
  fetchAdminGestorSales,
  fetchGestorSaleSettings,
  fetchMyGestorPayments,
  fetchMyGestorSales,
  rejectGestorSale,
} from './api';

export function useGestorSaleSettings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gestorSales.settings,
    queryFn: fetchGestorSaleSettings,
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useMyGestorSales(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gestorSales.mine,
    queryFn: fetchMyGestorSales,
    enabled,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useAdminGestorSales(filters = {}) {
  return useQuery({
    queryKey: queryKeys.gestorSales.admin(filters),
    queryFn: () => fetchAdminGestorSales(filters),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });
}

function useInvalidateGestorSales() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.gestorSales.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.gestores });
    queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
    queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications.mine });
  };
}

export function useCreateGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: createGestorSale,
    onSuccess: invalidate,
  });
}

export function useCreateManualGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: createManualGestorSale,
    onSuccess: invalidate,
  });
}

export function useCancelGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: cancelGestorSale,
    onSuccess: invalidate,
  });
}

export function useAcceptGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: acceptGestorSale,
    onSuccess: invalidate,
  });
}

export function useCloseGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: closeGestorSale,
    onSuccess: invalidate,
  });
}

export function useRejectGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: rejectGestorSale,
    onSuccess: invalidate,
  });
}

export function useDeleteGestorSale() {
  const invalidate = useInvalidateGestorSales();
  return useMutation({
    mutationFn: deleteGestorSale,
    onSuccess: invalidate,
  });
}

export function useMyGestorPayments(enabled = true) {
  return useQuery({
    queryKey: queryKeys.gestorPayments.mine,
    queryFn: fetchMyGestorPayments,
    enabled,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useAdminGestorPayments(filters = {}) {
  return useQuery({
    queryKey: queryKeys.gestorPayments.admin(filters),
    queryFn: () => fetchAdminGestorPayments(filters),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });
}

function useInvalidateGestorPayments() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.gestorPayments.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.gestorSales.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications.mine });
  };
}

export function useCreateGestorPaymentRequest() {
  const invalidate = useInvalidateGestorPayments();
  return useMutation({
    mutationFn: createGestorPaymentRequest,
    onSuccess: invalidate,
  });
}

export function useCancelGestorPaymentRequest() {
  const invalidate = useInvalidateGestorPayments();
  return useMutation({
    mutationFn: cancelGestorPaymentRequest,
    onSuccess: invalidate,
  });
}

export function useCloseGestorPayment() {
  const invalidate = useInvalidateGestorPayments();
  return useMutation({
    mutationFn: closeGestorPayment,
    onSuccess: invalidate,
  });
}

export function useCancelAdminGestorPayment() {
  const invalidate = useInvalidateGestorPayments();
  return useMutation({
    mutationFn: cancelAdminGestorPayment,
    onSuccess: invalidate,
  });
}

export function useCreateMonthlyGestorPayment() {
  const invalidate = useInvalidateGestorPayments();
  return useMutation({
    mutationFn: createMonthlyGestorPayment,
    onSuccess: invalidate,
  });
}
