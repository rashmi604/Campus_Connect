import axios from 'axios';

const normalizeBaseUrl = (value) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    return '/api';
  }
  return trimmed.replace(/\/+$/, '');
};

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

let inMemoryAccessToken = null;
let sharedRefreshPromise = null;
let onAuthSessionCleared = null;

export const getAccessToken = () => inMemoryAccessToken;

export const setAccessToken = (token) => {
  inMemoryAccessToken = token || null;
};

export const clearAccessToken = () => {
  inMemoryAccessToken = null;
};

export const setAuthFailureHandler = (handler) => {
  onAuthSessionCleared = typeof handler === 'function' ? handler : null;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'CampusConnect',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'CampusConnect',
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
    apiError.details = error.response.data?.details || null;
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

const shouldSkipRefresh = (url = '') => {
  return AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
};

export const refreshAccessToken = () => {
  if (sharedRefreshPromise) {
    return sharedRefreshPromise;
  }

  sharedRefreshPromise = refreshClient
    .post('/auth/refresh')
    .then((response) => {
      const data = response.data;
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
      }
      return data;
    })
    .catch((error) => {
      const normalized = normalizeApiError(error);
      if (normalized.status === 401 || normalized.status === 403) {
        clearAccessToken();
      }
      throw normalized;
    })
    .finally(() => {
      sharedRefreshPromise = null;
    });

  return sharedRefreshPromise;
};

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        clearAccessToken();
        if (onAuthSessionCleared) {
          onAuthSessionCleared();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export const checkApiHealth = async (signal) => {
  const response = await apiClient.get('/health', { signal });
  return response.data;
};
