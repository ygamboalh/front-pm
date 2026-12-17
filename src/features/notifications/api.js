import { strapiClient } from '@/shared/api/strapiClient';

export async function fetchMyNotifications() {
  const { data } = await strapiClient.get('/api/notifications/mine');
  const payload = data?.data ?? {};

  return {
    items: Array.isArray(payload.items) ? payload.items : [],
    unreadCount: Number(payload.unreadCount) || 0,
  };
}

export async function markNotificationRead(documentId) {
  const { data } = await strapiClient.post(
    `/api/notifications/${encodeURIComponent(documentId)}/read`,
  );
  return data?.data ?? null;
}

export async function markAllNotificationsRead() {
  await strapiClient.post('/api/notifications/read-all');
  return true;
}
