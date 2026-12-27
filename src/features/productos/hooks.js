import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  assignProductToVendor,
  deleteProduct,
  fetchProductStats,
  fetchProductTypes,
  fetchProducts,
  fetchPurchaseProducts,
  fetchSalesSummary,
  markProductSold,
  markProductShipped,
  registerSaleInCash,
  registerShippingInCash,
  returnProductFromVendor,
  returnProductToStore,
  saveProduct,
  updateProductPrice,
} from './api';

function useInvalidateProducts() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
    queryClient.invalidateQueries({ queryKey: queryKeys.shoppings.all });
  };
}

export function useProducts(filters) {
  return useQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: () => fetchProducts(filters),
    placeholderData: (previous) => previous,
    staleTime: 30 * 1000,
  });
}

export function useInfiniteProducts(filters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.products.list({ ...filters, infinite: true }),
    queryFn: ({ pageParam = 1 }) =>
      fetchProducts({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = Number(lastPage?.meta?.page) || 1;
      const pageCount = Number(lastPage?.meta?.pageCount) || 1;
      return page < pageCount ? page + 1 : undefined;
    },
    staleTime: 30 * 1000,
  });
}

export function useProductStats(status, options = {}) {
  return useQuery({
    queryKey: queryKeys.products.stats(status),
    queryFn: () => fetchProductStats(status),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useProductTypes() {
  return useQuery({
    queryKey: queryKeys.types.all,
    queryFn: fetchProductTypes,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePurchaseProducts() {
  return useQuery({
    queryKey: queryKeys.products.purchases,
    queryFn: fetchPurchaseProducts,
    staleTime: 30 * 1000,
  });
}

export function useSalesSummary() {
  return useQuery({
    queryKey: queryKeys.products.salesSummary,
    queryFn: fetchSalesSummary,
    staleTime: 30 * 1000,
  });
}

export function useAssignProductToVendor() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: assignProductToVendor,
    onSuccess: invalidate,
  });
}

export function useSaveProduct() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: saveProduct,
    onSettled: invalidate,
  });
}

export function useUpdateProductPrice() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: updateProductPrice,
    onSuccess: invalidate,
  });
}

export function useMarkProductSold() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: markProductSold,
    onSuccess: invalidate,
  });
}

export function useRegisterSaleInCash() {
  const invalidate = useInvalidateProducts();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registerSaleInCash,
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    },
  });
}

export function useMarkProductShipped() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: markProductShipped,
    onSuccess: invalidate,
  });
}

export function useRegisterShippingInCash() {
  const invalidate = useInvalidateProducts();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registerShippingInCash,
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: queryKeys.cash.all });
    },
  });
}

export function useReturnProductToStore() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: returnProductToStore,
    onSuccess: invalidate,
  });
}

export function useReturnProductFromVendor() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: returnProductFromVendor,
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateProducts();

  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: invalidate,
  });
}
