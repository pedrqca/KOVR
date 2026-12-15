import type { ProblemDetail } from '../types/api';
import type { UserProfile } from '../types/api';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  notifySessionExpired,
  notifySessionUpdated,
  setStoredUser,
  setTokens,
} from '../auth/authStorage';

const configuredBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');
const API_ROOT = `${configuredBase ?? ''}/api/v1`;
const PUBLIC_AUTH_ROUTES = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
]);
let refreshPromise: Promise<string> | null = null;

interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  usuario?: UserProfile;
}

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly fieldErrors: Record<string, string>;
  readonly problem: ProblemDetail | null;

  constructor(
    status: number,
    title: string,
    detail: string,
    fieldErrors: Record<string, string>,
    problem: ProblemDetail | null,
  ) {
    super(detail || title);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.fieldErrors = fieldErrors;
    this.problem = problem;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFieldErrors(detail: string, extensions: Record<string, unknown>): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  const errors = extensions.errors;
  if (isRecord(errors)) {
    for (const [field, message] of Object.entries(errors)) {
      if (typeof message === 'string') fieldErrors[field] = message;
    }
  }
  for (const entry of detail.split(';')) {
    const separator = entry.indexOf(':');
    if (separator > 0) {
      const field = entry.slice(0, separator).trim();
      const message = entry.slice(separator + 1).trim();
      if (field && message) fieldErrors[field] = message;
    }
  }
  return fieldErrors;
}

async function toApiError(response: Response): Promise<ApiError> {
  const responseText = await response.text();
  let value: unknown;
  try {
    value = responseText ? JSON.parse(responseText) as unknown : null;
  } catch {
    value = null;
  }

  const body = isRecord(value) ? value : {};
  const problem = isRecord(value) ? body as ProblemDetail : null;
  const title = typeof body.title === 'string' ? body.title : response.statusText || 'Erro na requisição';
  const detail = typeof body.detail === 'string' ? body.detail : 'Não foi possível concluir a operação.';
  return new ApiError(
    typeof body.status === 'number' ? body.status : response.status,
    title,
    detail,
    parseFieldErrors(detail, body),
    problem,
  );
}

function authRoute(path: string): string {
  return path.split('?')[0];
}

function isPublicAuthRoute(path: string): boolean {
  return PUBLIC_AUTH_ROUTES.has(authRoute(path));
}

function isAuthRoute(path: string): boolean {
  return authRoute(path).startsWith('/auth/');
}

async function sendRequest(path: string, init: RequestInit | undefined, accessToken: string | null): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!isPublicAuthRoute(path) && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  } else if (isPublicAuthRoute(path) || !accessToken) {
    headers.delete('Authorization');
  }

  try {
    return await fetch(`${API_ROOT}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'API indisponível', 'Não foi possível conectar ao servidor KOVR.', {}, null);
  }
}

async function performTokenRefresh(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new ApiError(401, 'Sessão expirada', 'Entre novamente para continuar.', {}, null);
  }

  let response: Response;
  try {
    response = await fetch(`${API_ROOT}/auth/refresh`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new ApiError(0, 'API indisponível', 'Não foi possível renovar a sessão.', {}, null);
  }
  if (!response.ok) throw await toApiError(response);
  const tokens = await response.json() as AuthTokensResponse;
  if (typeof tokens.accessToken !== 'string' || typeof tokens.refreshToken !== 'string') {
    throw new ApiError(500, 'Resposta inválida', 'A API retornou tokens inválidos.', {}, null);
  }
  setTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
  if (tokens.usuario) setStoredUser(tokens.usuario);
  notifySessionUpdated();
  return tokens.accessToken;
}

async function getRefreshedAccessToken(): Promise<string> {
  if (!refreshPromise) refreshPromise = performTokenRefresh();
  const currentRefresh = refreshPromise;
  try {
    return await currentRefresh;
  } finally {
    if (refreshPromise === currentRefresh) refreshPromise = null;
  }
}

function expireLocalSession(): void {
  clearSession();
  notifySessionExpired('Sua sessão expirou. Entre novamente para continuar.');
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) as T : undefined as T);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const publicAuthRoute = isPublicAuthRoute(path);
  const tokenUsed = publicAuthRoute ? null : getAccessToken();
  let response = await sendRequest(path, init, tokenUsed);

  if (response.status === 401 && !isAuthRoute(path)) {
    const latestToken = getAccessToken();
    if (latestToken && latestToken !== tokenUsed) {
      response = await sendRequest(path, init, latestToken);
      if (response.status !== 401) return readResponse<T>(response);
    }

    try {
      const accessToken = await getRefreshedAccessToken();
      const retryResponse = await sendRequest(path, init, accessToken);
      if (retryResponse.status === 401) throw await toApiError(retryResponse);
      return readResponse<T>(retryResponse);
    } catch (error) {
      expireLocalSession();
      throw error;
    }
  }

  return readResponse<T>(response);
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string, body?: unknown) =>
    request<void>(path, { method: 'DELETE', body: body === undefined ? undefined : JSON.stringify(body) }),
};
