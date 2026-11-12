export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const AUTH_PATHS = ['/auth/refresh', '/auth/logout', '/auth/otp/', '/auth/google'];

let refreshing: Promise<boolean> | null = null;

async function send(path: string, init: RequestInit): Promise<Response> {
  return fetch(`/api${path}`, { credentials: 'include', ...init });
}

async function readError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as {
    message?: string;
    code?: string;
  } | null;
  return new ApiError(response.status, body?.message ?? 'Something went wrong', body?.code);
}

function refreshSession(): Promise<boolean> {
  refreshing ??= send('/auth/refresh', { method: 'POST' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/**
 * Calls the API, renewing an expired session once before giving up.
 * @param path Path below /api, starting with a slash.
 * @param init Fetch options.
 * @returns The parsed JSON body, or undefined for an empty response.
 * @throws ApiError carrying the status and the server's message.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response = await send(path, init);

  if (response.status === 401 && !AUTH_PATHS.some((prefix) => path.startsWith(prefix))) {
    if (await refreshSession()) response = await send(path, init);
  }

  if (!response.ok) throw await readError(response);
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}

/**
 * Sends a JSON body to the API.
 * @param path Path below /api.
 * @param method HTTP method.
 * @param body Value serialised as the request body.
 * @returns The parsed JSON response.
 */
export function apiJson<T>(path: string, method: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
