import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { getStudentDashboardRequest } from '../services/studentService';

export function useStudentDashboard() {
  const { setUser } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError('');
      try {
        const data = await getStudentDashboardRequest(signal);
        if (signal?.aborted) return;
        setDashboard(data);
        if (data?.student) {
          setUser((prev) => ({ ...(prev || {}), ...data.student }));
        }
      } catch (err) {
        if (err.code === 'CANCELLED' || signal?.aborted) return;
        setError(err.message || 'Unable to load your dashboard right now.');
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [setUser],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  return {
    dashboard,
    isLoading,
    error,
    refresh: () => loadDashboard(),
  };
}
