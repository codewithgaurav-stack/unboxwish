import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (!savedToken) {
        if (isActive) setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (!isActive) return;
        setUser(data.user || data);
        setToken(savedToken);
      } catch {
        localStorage.removeItem('token');
        if (!isActive) return;
        setToken('');
        setUser(null);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    initAuth();

    return () => {
      isActive = false;
    };
  }, []);

  const login = (userData, authToken) => {
    if (authToken) {
      localStorage.setItem('token', authToken);
      setToken(authToken);
    }
    if (userData) {
      setUser(userData);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;