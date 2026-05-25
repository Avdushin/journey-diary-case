import type { AuthResponse, Journey, JourneyInput, User } from '../types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';

type RequestOptions = {
  token?: string | null;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error ?? 'Ошибка запроса к серверу');
  }
  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/auth/register', { method: 'POST', body: payload });
  },
  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/auth/login', { method: 'POST', body: payload });
  },
  me(token: string) {
    return request<User>('/me', { token });
  },
  listPublicJourneys(q = '') {
    const params = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return request<Journey[]>(`/journeys${params}`);
  },
  listMyJourneys(token: string) {
    return request<Journey[]>('/me/journeys', { token });
  },
  getJourney(id: number, token?: string | null) {
    return request<Journey>(`/journeys/${id}`, { token });
  },
  createJourney(token: string, payload: JourneyInput) {
    return request<Journey>('/journeys', { method: 'POST', token, body: payload });
  },
  updateJourney(token: string, id: number, payload: JourneyInput) {
    return request<Journey>(`/journeys/${id}`, { method: 'PUT', token, body: payload });
  },
  deleteJourney(token: string, id: number) {
    return request<void>(`/journeys/${id}`, { method: 'DELETE', token });
  },
};
