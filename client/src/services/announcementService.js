import { apiClient as api } from './api';

export const announcementService = {
  async listPublic(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    );
    const { data } = await api.get('/announcements', { params: clean });
    return data;
  },

  async getBySlug(slug) {
    const { data } = await api.get(`/announcements/${encodeURIComponent(slug)}`);
    return data.announcement;
  },

  async create(payload) {
    const { data } = await api.post('/announcements', payload);
    return data.announcement;
  },

  async update(announcementId, payload) {
    const { data } = await api.patch(`/announcements/${announcementId}`, payload);
    return data.announcement;
  },

  async publish(announcementId) {
    const { data } = await api.patch(`/announcements/${announcementId}/publish`);
    return data.announcement;
  },

  async archive(announcementId) {
    const { data } = await api.patch(`/announcements/${announcementId}/archive`);
    return data.announcement;
  },

  async remove(announcementId) {
    const { data } = await api.delete(`/announcements/${announcementId}`);
    return data;
  },
};
