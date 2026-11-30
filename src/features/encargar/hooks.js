import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  deleteEncargar,
  fetchEncargars,
  saveEncargar,
  setEncargarActive,
} from './api';

function useInvalidateEncargar() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.encargar.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.storefront.all });
  };
}

export function useEncargars(filters) {
  return useQuery({
    queryKey: queryKeys.encargar.list(filters),
    queryFn: () => fetchEncargars(filters),
    staleTime: 30 * 1000,
  });
}

export function useSaveEncargar() {
  const invalidate = useInvalidateEncargar();

  return useMutation({
    mutationFn: saveEncargar,
    onSuccess: invalidate,
  });
}

export function useDeleteEncargar() {
  const invalidate = useInvalidateEncargar();

  return useMutation({
    mutationFn: deleteEncargar,
    onSuccess: invalidate,
  });
}

export function useSetEncargarActive() {
  const invalidate = useInvalidateEncargar();

  return useMutation({
    mutationFn: setEncargarActive,
    onSuccess: invalidate,
  });
}
