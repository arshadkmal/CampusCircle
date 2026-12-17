import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, setAuthToken, setUnauthorizedHandler } from '../services/api';
import { ApiStudentProfile } from '../services/apiTypes';
import { authService, AuthSessionResponse, RegisterRequest } from '../services/authService';

export type WorkspaceMode = 'live' | 'demo';

interface AuthContextValue {
  mode: WorkspaceMode;
  user: ApiStudentProfile | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<ApiStudentProfile>;
  register: (input: RegisterRequest) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<ApiStudentProfile | null>;
  updateAuthUser: (profile: ApiStudentProfile) => void;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  onSessionExpired?: () => void;
}

export function AuthProvider({ children, onSessionExpired }: AuthProviderProps) {
  const [mode, setMode] = useState<WorkspaceMode>('live');
  const [user, setUser] = useState<ApiStudentProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshAuth = useCallback(async (): Promise<ApiStudentProfile | null> => {
    try {
      const res = await authService.me();
      setUser(res.student);
      setMode('live');
      return res.student;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    setAuthLoading(true);
    authService
      .me()
      .then((res) => {
        if (!active) return;
        setUser(res.student);
        setMode('live');
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setAuthToken(null);
      onSessionExpired?.();
    });
    return () => setUnauthorizedHandler(null);
  }, [onSessionExpired]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password);
    setMode('live');
    setUser(res.student);
    return res.student;
  }, []);

  const register = useCallback(async (input: RegisterRequest) => {
    const res = await authService.register(input);
    setMode('live');
    setUser(res.student);
    return res;
  }, []);

  const logout = useCallback(async () => {
    if (mode === 'live') {
      try {
        await authService.logout();
      } catch (err) {
        // Still clear local session even if server already invalidated token
        if (!(err instanceof ApiError && err.status === 401)) {
          setAuthToken(null);
        }
      }
    } else {
      setAuthToken(null);
    }
    setUser(null);
    setMode('live');
  }, [mode]);

  const enterDemoMode = useCallback(() => {
    // Isolate Demo Mode from any live user state or in-memory bearer token
    setAuthToken(null);
    setUser(null);
    setMode('demo');
  }, []);

  const exitDemoMode = useCallback(() => {
    // Return cleanly to live mode without carrying any demo or stale identity
    setAuthToken(null);
    setUser(null);
    setMode('live');
  }, []);

  const updateAuthUser = useCallback((profile: ApiStudentProfile) => {
    setUser(profile);
  }, []);

  const isAuthenticated = mode === 'demo' || Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        mode,
        user,
        isAuthenticated,
        authLoading,
        login,
        register,
        logout,
        refreshAuth,
        updateAuthUser,
        enterDemoMode,
        exitDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
