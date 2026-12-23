import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import {
  deleteStudentAvatarRequest,
  getStudentProfileRequest,
  updateStudentProfileRequest,
  uploadStudentAvatarRequest,
} from '../services/studentService';

export function useStudentProfile() {
  const { setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileCompletion, setProfileCompletion] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const applyServerPayload = useCallback(
    (data) => {
      if (data?.profile) {
        setProfile(data.profile);
        setUser(data.profile);
      }
      if (data?.profileCompletion) {
        setProfileCompletion(data.profileCompletion);
      }
    },
    [setUser],
  );

  const loadProfile = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError('');
      try {
        const data = await getStudentProfileRequest(signal);
        if (signal?.aborted) return;
        applyServerPayload(data);
      } catch (err) {
        if (err.code === 'CANCELLED' || signal?.aborted) return;
        setError(err.message || 'Unable to load your profile right now.');
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [applyServerPayload],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  const updateProfile = useCallback(
    async (payload) => {
      const data = await updateStudentProfileRequest(payload);
      applyServerPayload(data);
      return data;
    },
    [applyServerPayload],
  );

  const uploadAvatar = useCallback(
    async (file, onProgress) => {
      const data = await uploadStudentAvatarRequest(file, onProgress);
      applyServerPayload(data);
      return data;
    },
    [applyServerPayload],
  );

  const deleteAvatar = useCallback(async () => {
    const data = await deleteStudentAvatarRequest();
    applyServerPayload(data);
    return data;
  }, [applyServerPayload]);

  return {
    profile,
    profileCompletion,
    isLoading,
    error,
    refresh: () => loadProfile(),
    updateProfile,
    uploadAvatar,
    deleteAvatar,
  };
}
