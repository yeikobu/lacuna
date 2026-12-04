import type { AuthOptions, MeResponse, SettingsInput, StatsResponse, UserSettings, WordFilter, WordsResponse } from '../shared/types';

export class UnauthorizedError extends Error {}

/** Too many password attempts from this connection; try again in a minute. */
export class RateLimitedError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: 'same-origin', ...init });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 429) throw new RateLimitedError();
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  stats: (signal?: AbortSignal) => request<StatsResponse>('/api/stats', { signal }),
  words: (q: string, status: WordFilter, signal?: AbortSignal) =>
    request<WordsResponse>(`/api/words?${new URLSearchParams({ q, status })}`, { signal }),
  login: (password: string) =>
    request<void>('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  logout: () => request<void>('/api/logout', { method: 'POST' }),
  authOptions: () => request<AuthOptions>('/api/auth'),
  me: (signal?: AbortSignal) => request<MeResponse>('/api/me', { signal }),
  saveSettings: (input: SettingsInput) =>
    request<UserSettings>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
};
