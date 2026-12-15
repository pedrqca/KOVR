import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { apiClient, ApiError } from '../api/client';
import type { UserProfile } from '../types/api';
import {
  AUTH_EXPIRED_EVENT,
  AUTH_UPDATED_EVENT,
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setStoredUser,
  setTokens,
} from './authStorage';

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  usuario: UserProfile;
}

interface LogoutResult {
  serverRevoked: boolean;
  error: unknown | null;
}

interface AuthContextValue {
  isInitializing: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  sessionNotice: string | null;
  signIn: (email: string, senha: string) => Promise<void>;
  register: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<LogoutResult>;
  accountDeleted: () => void;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function saveAuthentication(response: AuthResponse) {
  setTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
  setStoredUser(response.usuario);
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    const hasSession = Boolean(getAccessToken() || getRefreshToken());
    setUser(hasSession ? getStoredUser() : null);
    setIsAuthenticated(hasSession);
    setIsInitializing(false);

    const handleExpired = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      clearSession();
      setUser(null);
      setIsAuthenticated(false);
      setSessionNotice(detail?.message ?? 'Sua sessão expirou. Entre novamente para continuar.');
    };
    const handleUpdated = () => {
      const updatedUser = getStoredUser();
      setUser((current) => current
        && updatedUser
        && current.id === updatedUser.id
        && current.email === updatedUser.email
        && current.temaPreferido === updatedUser.temaPreferido
        && current.descansoPadraoSeg === updatedUser.descansoPadraoSeg
        ? current
        : updatedUser);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    window.addEventListener(AUTH_UPDATED_EVENT, handleUpdated);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
      window.removeEventListener(AUTH_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  const completeAuthentication = useCallback((response: AuthResponse) => {
    saveAuthentication(response);
    setUser(response.usuario);
    setIsAuthenticated(true);
    setSessionNotice(null);
  }, []);

  const signIn = useCallback(async (email: string, senha: string) => {
    const response = await apiClient.post<AuthResponse>('/auth/login', { email, senha });
    completeAuthentication(response);
  }, [completeAuthentication]);

  const register = useCallback(async (email: string, senha: string) => {
    const response = await apiClient.post<AuthResponse>('/auth/register', { email, senha });
    completeAuthentication(response);
  }, [completeAuthentication]);

  const logout = useCallback(async (): Promise<LogoutResult> => {
    const refreshToken = getRefreshToken();
    let result: LogoutResult = { serverRevoked: true, error: null };
    try {
      if (refreshToken) {
        await apiClient.post<void>('/auth/logout', { refreshToken });
      }
    } catch (error) {
      result = { serverRevoked: false, error };
    } finally {
      clearSession();
      setUser(null);
      setIsAuthenticated(false);
      setSessionNotice(null);
    }
    return result;
  }, []);

  const accountDeleted = useCallback(() => {
    clearSession();
    setUser(null);
    setIsAuthenticated(false);
    setSessionNotice('Sua conta foi excluída. Você pode criar uma nova conta quando quiser.');
  }, []);

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  const value = useMemo(() => ({
    isInitializing,
    isAuthenticated,
    user,
    sessionNotice,
    signIn,
    register,
    logout,
    accountDeleted,
    clearSessionNotice,
  }), [
    isInitializing,
    isAuthenticated,
    user,
    sessionNotice,
    signIn,
    register,
    logout,
    accountDeleted,
    clearSessionNotice,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'E-mail ou senha inválidos.';
    if (error.status === 0) return 'Não foi possível conectar à API. Verifique a conexão e tente novamente.';
    return error.message;
  }
  return 'Não foi possível concluir a autenticação. Tente novamente.';
}
