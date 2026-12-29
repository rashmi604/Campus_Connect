import { apiClient as api } from './api';

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
  );

const triggerCsvDownload = (blobData, filename) => {
  const url = URL.createObjectURL(new Blob([blobData], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const adminService = {
  async getOverview() {
    const { data } = await api.get('/admin/dashboard/overview');
    return data.kpis;
  },

  async getUserAnalytics(months = 6) {
    const { data } = await api.get('/admin/analytics/users', { params: { months } });
    return data.analytics;
  },

  async getEventAnalytics(months = 6) {
    const { data } = await api.get('/admin/analytics/events', { params: { months } });
    return data.analytics;
  },

  async getRegistrationAnalytics(months = 6) {
    const { data } = await api.get('/admin/analytics/registrations', { params: { months } });
    return data.analytics;
  },

  async getAttendanceAnalytics(months = 6) {
    const { data } = await api.get('/admin/analytics/attendance', { params: { months } });
    return data.analytics;
  },

  async getOpportunityAnalytics(months = 6) {
    const { data } = await api.get('/admin/analytics/opportunities', { params: { months } });
    return data.analytics;
  },

  async listUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params: cleanParams(params) });
    return data;
  },

  async updateUserStatus(userId, payload) {
    const { data } = await api.patch(`/admin/users/${userId}/status`, payload);
    return data.user;
  },

  async updateUserRole(userId, payload) {
    const { data } = await api.patch(`/admin/users/${userId}/role`, payload);
    return data.user;
  },

  async listEvents(params = {}) {
    const { data } = await api.get('/admin/events', { params: cleanParams(params) });
    return data;
  },

  async cancelEvent(eventId, reason) {
    const { data } = await api.patch(`/admin/events/${eventId}/cancel`, { reason });
    return data.event;
  },

  async listOpportunities(params = {}) {
    const { data } = await api.get('/admin/opportunities', { params: cleanParams(params) });
    return data;
  },

  async moderateOpportunity(opportunityId, payload) {
    const { data } = await api.patch(`/admin/opportunities/${opportunityId}/moderate`, payload);
    return data.opportunity;
  },

  async listAnnouncements(params = {}) {
    const { data } = await api.get('/admin/announcements', { params: cleanParams(params) });
    return data;
  },

  async listAuditLogs(params = {}) {
    const { data } = await api.get('/admin/audit-logs', { params: cleanParams(params) });
    return data;
  },

  async exportCsv(resource) {
    const map = {
      users: ['/admin/exports/users', 'campusconnect-users.csv'],
      events: ['/admin/exports/events', 'campusconnect-events.csv'],
      opportunities: ['/admin/exports/opportunities', 'campusconnect-opportunities.csv'],
    };
    const [endpoint, filename] = map[resource];
    const response = await api.get(endpoint, { responseType: 'blob' });
    triggerCsvDownload(response.data, filename);
  },
};
