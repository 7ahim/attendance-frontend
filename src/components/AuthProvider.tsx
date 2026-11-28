'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';

// loading         -> we are still asking the backend who the user is
// authenticated   -> /auth/me returned a user
// unauthenticated -> /auth/me answered 401/403 (no valid cookie)
// error           -> we could not reach the backend, so we do not know
export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  expireSession: () => void; // call this when any API call answers 401
  retry: () => void; // ask /auth/me again after an "error"
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  // The only way we know who is logged in: ask the backend. We never read the cookie.
  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then(({ user }) => {
        if (cancelled) return;
        setUser(user);
        setStatus('authenticated');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const notLoggedIn = err instanceof ApiError && (err.status === 401 || err.status === 403);
        setUser(null);
        setStatus(notLoggedIn ? 'unauthenticated' : 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const login = useCallback(async (email: string, password: string) => {
    const { user } = await api.login(email, password); // backend sets the httpOnly cookie
    setUser(user);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout(); // backend clears the cookie
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const expireSession = useCallback(() => {
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(
    () => ({ user, status, login, logout, expireSession, retry }),
    [user, status, login, logout, expireSession, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
