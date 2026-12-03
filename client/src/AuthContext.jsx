import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { user: next } = await api.getMe();
    setUser(next);
    return next;
  }, []);

  useEffect(() => {
    localStorage.removeItem('helpdesk_user_id');
    if (!api.getToken()) {
      setLoading(false);
      return;
    }
    refresh()
      .catch(() => {
        api.setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refresh]);

  const adoptSession = useCallback(async (token) => {
    api.setToken(token);
    return refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { token } = await api.login({ email, password });
    await adoptSession(token);
  }, [adoptSession]);

  const register = useCallback(async ({ email, displayName, password }) => {
    const { token } = await api.register({ email, displayName, password });
    await adoptSession(token);
  }, [adoptSession]);

  const setup = useCallback(async ({ email, displayName, password }) => {
    const { token } = await api.setup({ email, displayName, password });
    await adoptSession(token);
  }, [adoptSession]);

  const completeAzureLogin = useCallback(async (idToken) => {
    const { token } = await api.azureLogin(idToken);
    await adoptSession(token);
  }, [adoptSession]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      api.setToken(null);
    }
    api.setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    setup,
    logout,
    refresh,
    completeAzureLogin,
    isAdmin: !!user?.isAdmin,
    canViewAllTickets: !!user?.canViewAllTickets,
    active: !!user?.active,
  }), [user, loading, login, register, setup, logout, refresh, completeAzureLogin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
