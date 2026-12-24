import { apiClient } from './api';

// Public discovery
export const listPublicEventsRequest = async (params = {}, signal) => {
  const response = await apiClient.get('/events', { params, signal });
  return response.data;
};

export const getEventDetailsRequest = async (identifier, signal) => {
  const response = await apiClient.get(`/events/${encodeURIComponent(identifier)}`, { signal });
  return response.data;
};

// Organizer management
export const getOrganizerDashboardRequest = async (signal) => {
  const response = await apiClient.get('/events/organizer/dashboard', { signal });
  return response.data;
};

export const listOrganizerEventsRequest = async (params = {}, signal) => {
  const response = await apiClient.get('/events/organizer/my-events', { params, signal });
  return response.data;
};

export const createEventRequest = async (payload) => {
  const response = await apiClient.post('/events', payload);
  return response.data;
};

export const updateEventRequest = async (eventId, payload) => {
  const response = await apiClient.patch(`/events/${eventId}`, payload);
  return response.data;
};

export const publishEventRequest = async (eventId) => {
  const response = await apiClient.patch(`/events/${eventId}/publish`);
  return response.data;
};

export const unpublishEventRequest = async (eventId) => {
  const response = await apiClient.patch(`/events/${eventId}/unpublish`);
  return response.data;
};

export const cancelEventRequest = async (eventId, reason = '') => {
  const response = await apiClient.patch(`/events/${eventId}/cancel`, { reason });
  return response.data;
};

export const deleteEventRequest = async (eventId) => {
  const response = await apiClient.delete(`/events/${eventId}`);
  return response.data;
};

export const uploadEventBannerRequest = async (eventId, file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('banner', file);
  const response = await apiClient.post(`/events/${eventId}/banner`, formData, {
    headers: { 'Content-Type': undefined },
    onUploadProgress: (event) => {
      if (typeof onUploadProgress === 'function' && event.total) {
        onUploadProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
      }
    },
  });
  return response.data;
};

export const deleteEventBannerRequest = async (eventId) => {
  const response = await apiClient.delete(`/events/${eventId}/banner`);
  return response.data;
};

// Student registrations & tickets
export const registerForEventRequest = async (eventId) => {
  const response = await apiClient.post(`/events/${eventId}/register`);
  return response.data;
};

export const cancelRegistrationRequest = async (eventId) => {
  const response = await apiClient.delete(`/events/${eventId}/register`);
  return response.data;
};

export const listMyRegistrationsRequest = async (params = {}, signal) => {
  const response = await apiClient.get('/registrations/me', { params, signal });
  return response.data;
};

export const getTicketRequest = async (registrationId, signal) => {
  const response = await apiClient.get(`/registrations/${registrationId}/ticket`, { signal });
  return response.data;
};

export const reissueTicketRequest = async (registrationId) => {
  const response = await apiClient.post(`/registrations/${registrationId}/ticket/reissue`);
  return response.data;
};

// Organizer attendance & CSV export
export const checkInTicketRequest = async (eventId, ticketCode) => {
  const response = await apiClient.post(`/events/${eventId}/attendance/check-in`, { ticketCode });
  return response.data;
};

export const listEventAttendanceRequest = async (eventId, params = {}, signal) => {
  const response = await apiClient.get(`/events/${eventId}/attendance`, { params, signal });
  return response.data;
};

export const getAttendanceStatsRequest = async (eventId, signal) => {
  const response = await apiClient.get(`/events/${eventId}/attendance/stats`, { signal });
  return response.data;
};

export const exportAttendeesCsvRequest = async (eventId) => {
  const response = await apiClient.get(`/events/${eventId}/attendees/export`, {
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="([^"]+)"/);
  return {
    blob: response.data,
    filename: match?.[1] || `campusconnect-attendees-${eventId}.csv`,
  };
};
