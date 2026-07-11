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

async function request<T>(path: string, method: string, body?: object, attempt = 0): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) headers['Authorization'] = `Bearer ${_token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    // Network/connection error — retry once (e.g. server cold start on Railway)
    if (attempt === 0) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      return request<T>(path, method, body, 1);
    }
    throw networkError;
  }

  let data: any = {};
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    // Retry once on temporary server errors (502/503/504)
    if (attempt === 0 && RETRY_STATUSES.has(res.status)) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      return request<T>(path, method, body, 1);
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

  del<T>(path: string): Promise<T> {
    return request<T>(path, 'DELETE');
  },
};
