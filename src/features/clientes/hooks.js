import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  deleteClient,
  fetchClients,
  fetchGestorClients,
  updateClient,
} from './api';

function useInvalidateClients() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
  };
}

export function useClients() {
  return useQuery({
    queryKey: queryKeys.clients.all,
    queryFn: fetchClients,
    staleTime: 60 * 1000,
  });
}

export function useGestorClients(enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.clients.all, 'gestor-list'],
    queryFn: fetchGestorClients,
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useUpdateClient() {
  const invalidate = useInvalidateClients();

  return useMutation({
    mutationFn: updateClient,
    onSuccess: invalidate,
  });
}

export function useDeleteClient() {
  const invalidate = useInvalidateClients();

  return useMutation({
    mutationFn: deleteClient,
    onSuccess: invalidate,
  });
}
