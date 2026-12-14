import type { ProblemDetail } from '../types/api';

const configuredBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '');
const API_ROOT = `${configuredBase ?? ''}/api/v1`;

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'API indisponível', 'Não foi possível conectar ao servidor KOVR.', {}, null);
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) as T : undefined as T);
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
};
