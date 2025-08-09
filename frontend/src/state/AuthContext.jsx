import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/apiClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });

  useEffect(() => {
    if (token) localStorage.setItem('token', token); else localStorage.removeItem('token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('user', JSON.stringify(user)); else localStorage.removeItem('user');
  }, [user]);

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    if (res.data?.success) {
      const { token: t, user: u } = res.data.data || res.data;
      setToken(t);
      setUser(u);
      return true;
    }
    return false;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({
    token,
    user,
    isAuthenticated: Boolean(token),
    setToken,
    setUser,
    login,
    logout
  }), [token, user]);

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function Protected({ children, requiredRoles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <div className="center"><a href="/login">Please login</a></div>;
  }
  if (requiredRoles && user && !requiredRoles.includes(user.role)) {
    return <div className="center">You do not have permission to view this page.</div>;
  }
  return children;
}

