import AsyncStorage from '@react-native-async-storage/async-storage';

type ApiEnv = 'local' | 'production';

const DEFAULT_LOCAL_BASE_URL = 'http://localhost:3000';
const DEFAULT_PRODUCTION_BASE_URL = 'https://unidos-api-production-2d26.up.railway.app';

const normalizeBaseUrl = (url: string): string => url.replace(/\/+$/, '');

const getApiEnvironment = (): ApiEnv => {
  const raw = (process.env.EXPO_PUBLIC_API_ENV ?? '').toLowerCase();
  if (raw === 'local' || raw === 'production') return raw;
  return __DEV__ ? 'local' : 'production';
};

const apiEnv = getApiEnvironment();
const localBaseUrl = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_API_BASE_URL_LOCAL ?? DEFAULT_LOCAL_BASE_URL,
);
const productionBaseUrl = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_API_BASE_URL_PRODUCTION ?? DEFAULT_PRODUCTION_BASE_URL,
);

export const BASE_URL = apiEnv === 'local' ? localBaseUrl : productionBaseUrl;
const TOKEN_KEY = '@unidos_app:jwt_token';

let _token: string | null = null;
let _onUnauthorized: (() => void) | null = null;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const RETRY_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAY_MS = 2000;
const IDEMPOTENT_RETRY_DELAY_MS = 1500;

export const generateRequestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;

type RequestBody = Record<string, unknown> & { requestId?: string };

async function request<T>(
  path: string,
  method: string,
  body?: object,
  attempt = 0,
  payload?: RequestBody,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) headers['Authorization'] = `Bearer ${_token}`;

  // requestId gerado uma vez e reutilizado em retries da mesma operação lógica.
  const finalBody: RequestBody | undefined =
    payload !== undefined
      ? payload
      : body !== undefined && method !== 'GET'
        ? {
            ...(body as RequestBody),
            requestId: (body as RequestBody).requestId ?? generateRequestId(),
          }
        : undefined;

  const requestId = finalBody?.requestId;
  if (requestId) {
    headers['Idempotency-Key'] = String(requestId);
  }

  // GET sempre pode retentar. POST/PUT/PATCH/DELETE só retentam se houver
  // requestId (servidor deduplica via Idempotency-Key / body.requestId).
  const safeToRetry =
    method === 'GET' || (method !== 'GET' && Boolean(requestId));

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: finalBody !== undefined ? JSON.stringify(finalBody) : undefined,
    });
  } catch (networkError) {
    if (attempt === 0 && safeToRetry) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      return request<T>(path, method, body, 1, finalBody);
    }
    throw networkError;
  }

  let data: any = {};
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    // 409 em andamento: espera e tenta de novo com o mesmo requestId (pega cache)
    if (attempt === 0 && safeToRetry && res.status === 409 && requestId) {
      await new Promise(resolve => setTimeout(resolve, IDEMPOTENT_RETRY_DELAY_MS));
      return request<T>(path, method, body, 1, finalBody);
    }

    if (attempt === 0 && safeToRetry && RETRY_STATUSES.has(res.status)) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      return request<T>(path, method, body, 1, finalBody);
    }

    if (res.status === 401 && _onUnauthorized) {
      _onUnauthorized();
    }
    throw new ApiError(res.status, data?.error ?? 'Erro desconhecido');
  }
  return data as T;
}

export const ApiClient = {
  async initToken(): Promise<void> {
    try {
      _token = await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      _token = null;
    }
  },

  setToken(token: string | null): void {
    _token = token;
    if (token) {
      AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
    } else {
      AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
    }
  },

  getToken(): string | null {
    return _token;
  },

  setOnUnauthorized(callback: (() => void) | null): void {
    _onUnauthorized = callback;
  },

  get<T>(path: string): Promise<T> {
    return request<T>(path, 'GET');
  },

  post<T>(path: string, body: object): Promise<T> {
    return request<T>(path, 'POST', body);
  },

  put<T>(path: string, body: object): Promise<T> {
    return request<T>(path, 'PUT', body);
  },

  patch<T>(path: string, body: object): Promise<T> {
    return request<T>(path, 'PATCH', body);
  },

  del<T>(path: string, body?: object): Promise<T> {
    return request<T>(path, 'DELETE', body);
  },
};
