import { apiClient } from './api';

export const getStudentProfileRequest = async (signal) => {
  const response = await apiClient.get('/students/me/profile', { signal });
  return response.data;
};

export const updateStudentProfileRequest = async (payload) => {
  const response = await apiClient.patch('/students/me/profile', payload);
  return response.data;
};

export const getStudentDashboardRequest = async (signal) => {
  const response = await apiClient.get('/students/me/dashboard', { signal });
  return response.data;
};

export const uploadStudentAvatarRequest = async (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('avatar', file);

  const response = await apiClient.post('/students/me/avatar', formData, {
    headers: { 'Content-Type': undefined },
    onUploadProgress: (event) => {
      if (typeof onUploadProgress === 'function' && event.total) {
        const percentage = Math.round((event.loaded * 100) / event.total);
        onUploadProgress(Math.min(100, Math.max(0, percentage)));
      }
    },
  });

  return response.data;
};

export const deleteStudentAvatarRequest = async () => {
  const response = await apiClient.delete('/students/me/avatar');
  return response.data;
};
