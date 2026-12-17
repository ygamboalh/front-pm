import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './api';

function markItemRead(current, documentId) {
  if (!current) return current;

  let changed = false;
  const items = (current.items ?? []).map((item) => {
    if (String(item.documentId || item.id) !== String(documentId) || item.read) {
      return item;
    }
    changed = true;
    return { ...item, read: true, readAt: new Date().toISOString() };
  });

  if (!changed) return current;

  return {
    ...current,
    items,
    unreadCount: Math.max(0, (Number(current.unreadCount) || 0) - 1),
  };
}

function markAllReadInCache(current) {
  if (!current) return current;

  return {
    ...current,
    items: (current.items ?? []).map((item) =>
      item.read ? item : { ...item, read: true, readAt: new Date().toISOString() },
    ),
    unreadCount: 0,
  };
}

export function useMyNotifications(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.mine,
    queryFn: fetchMyNotifications,
    enabled,
    staleTime: 15 * 1000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60 * 1000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,
    onMutate: async (documentId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.mine });
      const previous = queryClient.getQueryData(queryKeys.notifications.mine);
      queryClient.setQueryData(queryKeys.notifications.mine, (current) =>
        markItemRead(current, documentId),
      );
      return { previous };
    },
    onError: (_error, _documentId, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKeys.notifications.mine, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.mine });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.mine });
      const previous = queryClient.getQueryData(queryKeys.notifications.mine);
      queryClient.setQueryData(queryKeys.notifications.mine, (current) =>
        markAllReadInCache(current),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKeys.notifications.mine, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.mine });
    },
  });
}
