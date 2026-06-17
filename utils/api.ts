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

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, method: string, body?: object): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) headers['Authorization'] = `Bearer ${_token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data: any = {};
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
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
