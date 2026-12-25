/** An error from the API, with the server's code and a message that is safe to show. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: { field: string; message: string }[];

  constructor(status: number, code: string, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Requests where a 401 is a normal answer, not a sign that the session has ended. */
const AUTH_PATHS = new Set(['/auth/login', '/auth/signup', '/auth/me']);

let onUnauthorized: (() => void) | null = null;

/** The auth provider registers here so an ended session anywhere in the app logs the user out. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Is it running?');
  }
  if (res.status === 204) return undefined as T;
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new ApiError(res.status, 'NETWORK_ERROR', 'Cannot reach the server. Is it running?');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !AUTH_PATHS.has(path)) onUnauthorized?.();
    const err = data?.error;
    throw new ApiError(res.status, err?.code ?? 'UNKNOWN', err?.message ?? 'Something went wrong', err?.details);
  }
  return data as T;
}
