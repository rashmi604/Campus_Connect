import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './authContextValue';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  setAuthFailureHandler,
} from '../services/api';
import {
  forgotPasswordRequest,
  getCurrentUserRequest,
  loginRequest,
  logoutAllRequest,
  logoutRequest,
  refreshSessionRequest,
  registerRequest,
  resetPasswordRequest,
} from '../services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setTokenState] = useState(() => getAccessToken());
  const [isLoading, setIsLoading] = useState(true);
  const bootstrapPromiseRef = useRef(null);

  const applyAuthenticatedState = useCallback((nextUser, nextToken) => {
    setAccessToken(nextToken || null);
    setTokenState(nextToken || null);
    setUser(nextUser || null);
  }, []);

  const clearAuthenticatedState = useCallback(() => {
    clearAccessToken();
    setTokenState(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearAuthenticatedState);
    return () => setAuthFailureHandler(null);
  }, [clearAuthenticatedState]);

  useEffect(() => {
    let active = true;

    if (!bootstrapPromiseRef.current) {
      bootstrapPromiseRef.current = refreshSessionRequest();
    }

    bootstrapPromiseRef.current
      .then((data) => {
        if (!active) return;
        if (data?.user && data?.accessToken) {
          applyAuthenticatedState(data.user, data.accessToken);
        } else {
          clearAuthenticatedState();
        }
      })
      .catch(() => {
        if (!active) return;
        clearAuthenticatedState();
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [applyAuthenticatedState, clearAuthenticatedState]);

  const register = useCallback(
    async (payload) => {
      const data = await registerRequest(payload);
      applyAuthenticatedState(data.user, data.accessToken);
      return data;
    },
    [applyAuthenticatedState],
  );

  const login = useCallback(
    async (payload) => {
      const data = await loginRequest(payload);
      applyAuthenticatedState(data.user, data.accessToken);
      return data;
    },
    [applyAuthenticatedState],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearAuthenticatedState();
    }
  }, [clearAuthenticatedState]);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllRequest();
    } finally {
      clearAuthenticatedState();
    }
  }, [clearAuthenticatedState]);

  const refreshUser = useCallback(async () => {
    const data = await getCurrentUserRequest();
    if (data?.user) {
      setUser(data.user);
    }
    return data?.user || null;
  }, []);

  const refreshSession = useCallback(async () => {
    const data = await refreshSessionRequest();
    if (data?.user && data?.accessToken) {
      applyAuthenticatedState(data.user, data.accessToken);
    }
    return data;
  }, [applyAuthenticatedState]);

  const forgotPassword = useCallback((email) => forgotPasswordRequest({ email }), []);

  const resetPassword = useCallback(
    (token, payload) => resetPasswordRequest(token, payload),
    [],
  );

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isLoading,
      register,
      login,
      logout,
      logoutAll,
      refreshUser,
      refreshSession,
      forgotPassword,
      resetPassword,
      setUser,
    }),
    [
      user,
      accessToken,
      isLoading,
      register,
      login,
      logout,
      logoutAll,
      refreshUser,
      refreshSession,
      forgotPassword,
      resetPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
