import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setInitializing(false);
      return null;
    }

    try {
      const response = await fetchCurrentUser();
      if (response.ok && response.data?.user) {
        setUser(response.data.user);
        setToken(activeToken);
        return response.data.user;
      }
      clearSession();
      return null;
    } catch {
      return null;
    } finally {
      setInitializing(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    if (response.ok && response.data?.token) {
      setStoredToken(response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);
    }
    return response;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await registerUser(payload);
    if (response.ok && response.data?.token) {
      setStoredToken(response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);
    }
    return response;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
