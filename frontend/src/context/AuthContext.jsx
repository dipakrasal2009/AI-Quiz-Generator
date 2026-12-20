import { createContext, useCallback, useEffect, useState } from 'react';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const profile = await authService.getMe();
      setUser(profile);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = async ({ email, password, rememberMe = true }) => {
    const data = await authService.login({
      email,
      password,
      remember_me: rememberMe,
    });
    setStoredToken(data.access_token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async ({ full_name, email, password, confirm_password }) => {
    const data = await authService.register({
      full_name,
      email,
      password,
      confirm_password,
    });
    setStoredToken(data.access_token, true);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, login, register, logout, refreshUser: loadUser }}>
      {children}
    </AuthContext.Provider>
  );
}
