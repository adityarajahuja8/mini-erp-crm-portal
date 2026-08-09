import api from './client';
import { AppNotification } from '../types';

export const notificationsApi = {
  list: (limit = 30) => api.get<{ success: boolean; data: { notifications: AppNotification[]; unreadCount: number } }>(`/notifications?limit=${limit}`),
  markRead: (id: string) => api.patch<{ success: boolean }>(`/notifications/${id}/read`),
  markAllRead: () => api.patch<{ success: boolean }>(`/notifications/read-all`),
};
