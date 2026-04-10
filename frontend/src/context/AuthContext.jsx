import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { TOKEN_STORAGE_KEY } from '../api/client';
import { connectSocket, disconnectSocket } from '../sockets/socket';
import { AuthContext } from './AuthContext.js';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      return;
    }
    authApi
      .fetchMe()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        connectSocket(storedToken);
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setError(null);
    try {
      const { token: t, user: u } = await authApi.login({ email, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, t);
      setToken(t);
      setUser(u);
      connectSocket(t);
      return true;
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Login failed';
      setError(msg);
      return false;
    }
  }, []);

  const signup = useCallback(async ({ email, password, name }) => {
    setError(null);
    try {
      const { token: t, user: u } = await authApi.signup({ email, password, name });
      localStorage.setItem(TOKEN_STORAGE_KEY, t);
      setToken(t);
      setUser(u);
      connectSocket(t);
      return true;
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error) || 'Signup failed';
      setError(msg);
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    disconnectSocket();
  }, []);

  const value = useMemo(
    () => ({ token, user, loading, error, login, signup, logout }),
    [token, user, loading, error, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
