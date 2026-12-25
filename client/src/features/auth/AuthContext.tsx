import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authApi } from '../../api/auth';
import { ApiError, setUnauthorizedHandler } from '../../api/http';
import type { User } from '../../api/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Set when we could not check the session (server down, network error), as opposed to "not logged in". */
  sessionError: string | null;
  retrySession: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  /** Throws if the server could not be told, so the caller can say so instead of pretending. */
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Goes up on every login, signup or logout, so a slow session check cannot undo a newer change.
  const authChange = useRef(0);

  useEffect(() => {
    const started = authChange.current;
    let alive = true;
    setLoading(true);
    authApi
      .me()
      .then((u) => {
        if (alive && started === authChange.current) {
          setUser(u);
          setSessionError(null);
        }
      })
      .catch((e) => {
        if (!alive || started !== authChange.current) return;
        if (e instanceof ApiError && e.status === 401) {
          setUser(null);
          setSessionError(null);
        } else {
          setSessionError(e instanceof ApiError ? e.message : 'Could not check your session');
        }
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [attempt]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      authChange.current += 1;
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const retrySession = useCallback(() => setAttempt((n) => n + 1), []);

  const login = useCallback(async (email: string, password: string) => {
    const u = await authApi.login(email, password);
    authChange.current += 1;
    setSessionError(null);
    setUser(u);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const u = await authApi.signup(name, email, password);
    authChange.current += 1;
    setSessionError(null);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (e) {
      // 401 means the session had already ended, which is the result we wanted.
      if (!(e instanceof ApiError && e.status === 401)) throw e;
    }
    authChange.current += 1;
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, sessionError, retrySession, login, signup, logout }),
    [user, loading, sessionError, retrySession, login, signup, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
