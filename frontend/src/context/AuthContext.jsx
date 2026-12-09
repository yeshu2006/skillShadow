import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getErrorMessage, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, tone = 'default') => {
    const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      return data;
    } catch {
      setStoredToken('');
      setUser(null);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(
    async ({ email, password }) => {
      const { data } = await api.post('/auth/login', { email, password });
      setStoredToken(data.token);
      setUser(data.user);
      setProfile(data.profile);
      notify(`Welcome back, ${data.user.name}`, 'success');
      return data;
    },
    [notify]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      setStoredToken(data.token);
      setUser(data.user);
      setProfile(data.profile);
      notify(`Account created for ${data.user.name}`, 'success');
      return data;
    },
    [notify]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    setStoredToken('');
    setUser(null);
    setProfile(null);
    notify('Signed out successfully');
  }, [notify]);

  const value = {
    user,
    profile,
    setProfile,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshMe,
    toasts,
    notify,
    dismissToast,
    getErrorMessage,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
