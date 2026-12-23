import { apiClient, refreshAccessToken } from './api';

export const registerRequest = async (payload) => {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
};

export const loginRequest = async (payload) => {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
};

export const refreshSessionRequest = () => refreshAccessToken();

export const logoutRequest = async () => {
  const response = await apiClient.post('/auth/logout');
  return response.data;
};

export const logoutAllRequest = async () => {
  const response = await apiClient.post('/auth/logout-all');
  return response.data;
};

export const getCurrentUserRequest = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data;
};

export const forgotPasswordRequest = async (payload) => {
  const response = await apiClient.post('/auth/forgot-password', payload);
  return response.data;
};

export const resetPasswordRequest = async (token, payload) => {
  const response = await apiClient.post(
    `/auth/reset-password/${encodeURIComponent(token)}`,
    payload,
  );
  return response.data;
};
