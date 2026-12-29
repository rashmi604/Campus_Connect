import { apiClient as api } from './api';

export const notificationService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    );
    const { data } = await api.get('/notifications', { params: clean });
    return data;
  },

  async getUnreadCount() {
    const { data } = await api.get('/notifications/unread-count');
    return data.unreadCount ?? 0;
  },

  async markAsRead(notificationId) {
    const { data } = await api.patch(`/notifications/${notificationId}/read`);
    return data.notification;
  },

  async markAllAsRead() {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },

  async remove(notificationId) {
    const { data } = await api.delete(`/notifications/${notificationId}`);
    return data;
  },
};
