import React, { createContext, useContext, useState, useEffect } from 'react';
import * as api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const completeAzureLogin = async (account) => {
    const email = account?.username;
    const name = account?.name;
    const azureId = account?.localAccountId;
    const { user: u } = await api.register({ email, displayName: name, azureId });
    localStorage.setItem('helpdesk_user_id', u.id);
    const { user: full } = await api.getMe(u.id);
    setUser(full);
  };

  const loadMe = async (id) => {
    try {
      const { user: u } = await api.getMe(id);
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('helpdesk_user_id');
    if (stored) loadMe(stored);
    else setLoading(false);
  }, []);

  const login = async (emailOrId) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailOrId, displayName: emailOrId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    const u = data.user;
    localStorage.setItem('helpdesk_user_id', u.id);
    const { user: full } = await api.getMe(u.id);
    setUser(full);
  };

  const logout = () => {
    localStorage.removeItem('helpdesk_user_id');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    logout,
    completeAzureLogin,
    isApproved: user?.approved === 1,
    canApproveUsers: user?.canApproveUsers,
    userId: user?.id,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
