import type { UserProfile } from '../types/api';

const ACCESS_TOKEN_KEY = 'kovr.accessToken';
const REFRESH_TOKEN_KEY = 'kovr.refreshToken';
const USER_KEY = 'kovr.authenticatedUser';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function getStoredUser(): UserProfile | null {
  const rawUser = localStorage.getItem(USER_KEY);
  if (!rawUser) return null;

  try {
    const user: unknown = JSON.parse(rawUser);
    if (
      typeof user === 'object'
      && user !== null
      && 'id' in user
      && typeof user.id === 'string'
      && 'email' in user
      && typeof user.email === 'string'
      && 'temaPreferido' in user
      && (user.temaPreferido === 'DARK' || user.temaPreferido === 'LIGHT')
      && 'descansoPadraoSeg' in user
      && typeof user.descansoPadraoSeg === 'number'
    ) {
      return user as UserProfile;
    }
  } catch {
    localStorage.removeItem(USER_KEY);
  }
  return null;
}

export function setStoredUser(user: UserProfile): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export const AUTH_EXPIRED_EVENT = 'kovr:auth-expired';
export const AUTH_UPDATED_EVENT = 'kovr:auth-updated';

export function notifySessionExpired(message: string): void {
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, { detail: { message } }));
}

export function notifySessionUpdated(): void {
  window.dispatchEvent(new Event(AUTH_UPDATED_EVENT));
}
