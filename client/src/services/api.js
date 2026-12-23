import axios from 'axios';

const normalizeBaseUrl = (value) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return '/api';
  }
  return trimmed.replace(/\/+$/, '');
};

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 6000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const normalizeApiError = (error) => {
  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    const cancelledError = new Error('Request cancelled');
    cancelledError.code = 'CANCELLED';
    return cancelledError;
  }

  if (error.response) {
    const status = error.response.status;
    const isJsonApiError =
      error.response.data &&
      typeof error.response.data === 'object' &&
      typeof error.response.data.message === 'string';

    if ([502, 503, 504].includes(status) || (status === 500 && !isJsonApiError)) {
      const proxyError = new Error('Unable to reach the CampusConnect API server.');
      proxyError.code = 'API_UNAVAILABLE';
      proxyError.status = status;
      return proxyError;
    }

    const apiError = new Error(
      error.response.data?.message || `API responded with status ${status}`,
    );
    apiError.code = 'SERVER_ERROR';
    apiError.status = status;
    return apiError;
  }

  const isTimeout = error.code === 'ECONNABORTED';
  const unavailableError = new Error(
    isTimeout
      ? 'The API request timed out. Please verify the backend server is responsive.'
      : 'Unable to reach the CampusConnect API server.',
  );
  unavailableError.code = 'API_UNAVAILABLE';
  return unavailableError;
};

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
);

export const checkApiHealth = async (signal) => {
  const response = await apiClient.get('/health', { signal });
  return response.data;
};
