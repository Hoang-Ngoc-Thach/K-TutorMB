import { apiFetch } from '@/api/client';

export type LearnerNotification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  isRead: boolean;
  readAt: string | null;
  reaction: string | null;
  createdAt: string;
};
export type LearnerNotificationsResponse = { items: LearnerNotification[]; unreadCount: number };

export function getNotificationsRequest() {
  return apiFetch<LearnerNotificationsResponse>('/notifications');
}

export function markNotificationReadRequest(id: string, reaction?: string) {
  return apiFetch<LearnerNotification>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
    body: reaction ? { reaction } : {},
  });
}
