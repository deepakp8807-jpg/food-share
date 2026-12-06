import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import authService from '../api/authService';
import {
  getApiErrorMessage,
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  USER_STORAGE_KEY,
} from '../api/axiosClient';

const AuthContext = createContext(null);
const FOCUS_SYNC_COOLDOWN_MS = 3000;

export function getDashboardPath(role) {
  return role === 'Admin' ? '/admin' : '/dashboard';
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [sessionNotice, setSessionNotice] = useState('');
  const lastSyncAtRef = useRef(0);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setSessionNotice('');
  }, []);

  const clearSession = useCallback((notice = '') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      clearSession(
        event.detail?.message || 'Your session has expired. Please login again.'
      );
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [clearSession]);

  const syncCurrentUser = useCallback(async ({ clearOnError = false } = {}) => {
    if (!token) return null;

    try {
      const data = await authService.getMe();
      if (data?.user) {
        const serialized = JSON.stringify(data.user);
        if (localStorage.getItem(USER_STORAGE_KEY) !== serialized) {
          localStorage.setItem(USER_STORAGE_KEY, serialized);
          setUser(data.user);
        }
        return data.user;
      }
      return null;
    } catch (error) {
      if (clearOnError) {
        clearSession(getApiErrorMessage(error, 'Session expired. Please login again.'));
      }
      return null;
    }
  }, [token, clearSession]);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }

      lastSyncAtRef.current = Date.now();
      await syncCurrentUser({ clearOnError: true });
      if (active) setAuthLoading(false);
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [token, syncCurrentUser]);

  useEffect(() => {
    if (!token) return undefined;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncAtRef.current < FOCUS_SYNC_COOLDOWN_MS) return;
      lastSyncAtRef.current = now;
      syncCurrentUser();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [token, syncCurrentUser]);

  const register = async (payload) => {
    const data = await authService.register(payload);
    if (data?.token && data?.user) {
      persistSession(data.token, data.user);
    }
    return data;
  };

  const login = async (payload) => {
    const data = await authService.login(payload);
    if (data?.token && data?.user) {
      persistSession(data.token, data.user);
    }
    return data;
  };

  const logout = useCallback(() => {
    clearSession('');
  }, [clearSession]);

  const updateAuthUser = useCallback((updatedUser) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        authLoading,
        sessionNotice,
        clearSessionNotice,
        register,
        login,
        logout,
        updateAuthUser,
        refreshUser: syncCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
