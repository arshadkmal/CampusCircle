export interface ApiErrorEnvelope {
  success: false;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string> | unknown;
  };
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  message?: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string> | unknown;
  public readonly endpoint?: string;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: Record<string, string> | unknown,
    endpoint?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.endpoint = endpoint;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

// Held strictly in JS memory (never written to localStorage/sessionStorage).
// Browser refresh persistence is handled securely via the backend's HttpOnly session cookie.
let inMemoryAccessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim() ? token.trim() : null;
}

export function getAuthToken(): string | null {
  return inMemoryAccessToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  skipAuthErrorHook?: boolean;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${API_BASE_URL}${normalizedPath}`;
  if (!query) return fullPath;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${fullPath}?${qs}` : fullPath;
}

function formatValidationDetails(details: unknown): string {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return '';
  const entries = Object.entries(details as Record<string, unknown>)
    .map(([field, msg]) => `${field}: ${String(msg)}`)
    .filter(Boolean);
  return entries.join('; ');
}

async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = buildUrl(path, options.query);
  const endpoint = `${method} ${url}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'CampusCircle',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiError(
      0,
      'Unable to reach the CampusCircle server. Please check your connection and try again.',
      'NETWORK_ERROR',
      undefined,
      endpoint,
    );
  }

  let parsed: ApiSuccessEnvelope<T> | ApiErrorEnvelope | null = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      parsed = (await response.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || (parsed && parsed.success === false)) {
    const errPayload = parsed && parsed.success === false ? parsed.error : undefined;
    const baseMessage =
      errPayload?.message ||
      (response.status === 503
        ? 'Database service is currently unavailable. Configure MONGODB_URI on the server.'
        : `Request failed with status ${response.status}.`);
    const code = errPayload?.code || `HTTP_${response.status}`;
    const detailsText = formatValidationDetails(errPayload?.details);
    const message =
      import.meta.env.DEV && detailsText
        ? `${baseMessage} (${endpoint} — ${detailsText})`
        : detailsText && response.status === 400
          ? `${baseMessage} (${detailsText})`
          : baseMessage;

    if (response.status === 401 && !options.skipAuthErrorHook) {
      inMemoryAccessToken = null;
      unauthorizedHandler?.();
    }

    throw new ApiError(response.status, message, code, errPayload?.details, endpoint);
  }

  if (parsed && 'data' in parsed) {
    return parsed.data;
  }

  return parsed as unknown as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, { ...options, body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, { ...options, body }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options),
};
