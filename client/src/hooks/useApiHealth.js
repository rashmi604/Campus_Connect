import { useCallback, useEffect, useRef, useState } from 'react';
import { checkApiHealth } from '../services/api';

export function useApiHealth() {
  const [state, setState] = useState({
    status: 'loading',
    data: null,
    error: null,
    lastChecked: null,
  });

  const controllerRef = useRef(null);

  const runCheck = useCallback(async () => {
    if (controllerRef.current) {
      controllerRef.current.abort();
    }

    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({
      ...prev,
      status: 'loading',
      error: null,
    }));

    try {
      const payload = await checkApiHealth(controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      const isDbConnected = payload?.database === 'connected';
      setState({
        status: isDbConnected ? 'connected' : 'degraded',
        data: payload,
        error: null,
        lastChecked: new Date(),
      });
    } catch (err) {
      if (err.code === 'CANCELLED' || controller.signal.aborted) {
        return;
      }

      setState({
        status: err.code === 'API_UNAVAILABLE' ? 'unavailable' : 'error',
        data: null,
        error: err.message || 'Unable to verify API status.',
        lastChecked: new Date(),
      });
    }
  }, []);

  useEffect(() => {
    runCheck();
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
    };
  }, [runCheck]);

  return {
    ...state,
    refresh: runCheck,
  };
}
