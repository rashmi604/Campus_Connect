import { apiClient as api } from './api';

export const opportunityService = {
  async listPublic(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    );
    const { data } = await api.get('/opportunities', { params: clean });
    return data;
  },

  async getDetails(slugOrId) {
    const { data } = await api.get(`/opportunities/${encodeURIComponent(slugOrId)}`);
    return data.opportunity;
  },

  async listSaved(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    );
    const { data } = await api.get('/opportunities/saved/me', { params: clean });
    return data;
  },

  async save(opportunityId) {
    const { data } = await api.post(`/opportunities/${opportunityId}/save`);
    return data;
  },

  async unsave(opportunityId) {
    const { data } = await api.delete(`/opportunities/${opportunityId}/save`);
    return data;
  },

  async getSavedStatus(opportunityId) {
    const { data } = await api.get(`/opportunities/${opportunityId}/saved-status`);
    return data;
  },

  async listMine(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    );
    const { data } = await api.get('/opportunities/manage/mine', { params: clean });
    return data;
  },

  async create(payload) {
    const { data } = await api.post('/opportunities', payload);
    return data;
  },

  async update(opportunityId, payload) {
    const { data } = await api.patch(`/opportunities/${opportunityId}`, payload);
    return data;
  },

  async remove(opportunityId) {
    const { data } = await api.delete(`/opportunities/${opportunityId}`);
    return data;
  },
};
