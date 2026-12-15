import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { kovrApi } from '../api/kovrApi';
import type { ThemePreference, UserProfile } from '../types/api';
import { useAuth } from '../auth/AuthContext';

interface ThemeContextValue {
  theme: ThemePreference;
  profile: UserProfile | null;
  isLoading: boolean;
  syncError: string | null;
  toggleTheme: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = 'kovr.theme';

function storedTheme(): ThemePreference {
  return localStorage.getItem(THEME_STORAGE_KEY) === 'LIGHT' ? 'LIGHT' : 'DARK';
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const { isAuthenticated, isInitializing: isAuthInitializing } = useAuth();
  const [theme, setTheme] = useState<ThemePreference>(storedTheme);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const applyTheme = useCallback((nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    document.documentElement.dataset.theme = nextTheme.toLowerCase();
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', nextTheme === 'DARK' ? '#17171c' : '#f5f3f4');
  }, []);

  const refreshProfile = useCallback(async () => {
    const user = await kovrApi.getMe();
    setProfile(user);
    applyTheme(user.temaPreferido);
    setSyncError(null);
    return user;
  }, [applyTheme]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme.toLowerCase();
  }, [theme]);

  useEffect(() => {
    if (isAuthInitializing) return;
    if (!isAuthenticated) {
      setProfile(null);
      setSyncError(null);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    kovrApi.getMe()
      .then((user) => {
        if (!active) return;
        setProfile(user);
        applyTheme(user.temaPreferido);
        setSyncError(null);
      })
      .catch(() => {
        if (!active) return;
        setSyncError('Preferências não sincronizadas. Verifique a conexão com a API.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [applyTheme, isAuthenticated, isAuthInitializing]);

  const toggleTheme = useCallback(async () => {
    const previous = theme;
    const next = previous === 'DARK' ? 'LIGHT' : 'DARK';
    applyTheme(next);
    setSyncError(null);
    if (!isAuthenticated) return;
    try {
      const user = await kovrApi.updateMe({ temaPreferido: next });
      setProfile(user);
    } catch {
      applyTheme(previous);
      setSyncError('Não foi possível salvar o tema. A alteração foi desfeita.');
    }
  }, [applyTheme, isAuthenticated, theme]);

  const value = useMemo(() => ({
    theme, profile, isLoading, syncError, toggleTheme, refreshProfile,
  }), [theme, profile, isLoading, syncError, toggleTheme, refreshProfile]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme deve ser usado dentro de ThemeProvider.');
  return context;
}
