import type {
  AuthOptions,
  LessonsResponse,
  MeResponse,
  SettingsInput,
  StatsResponse,
  UsageResponse,
  UserSettings,
  WordEdit,
  WordFilter,
  WordsResponse,
  WordView,
} from '../shared/types';
import type { ReadyLesson } from '../shared/lessons';

export class UnauthorizedError extends Error {}

/** Too many password attempts from this connection; try again in a minute. */
export class RateLimitedError extends Error {}

/** The server refused the request with a reason (for example a term that is already saved). */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: 'same-origin', ...init });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 429) throw new RateLimitedError();
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new RequestError(res.status, body.error ?? 'error');
  }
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
  updateWord: (id: number, patch: WordEdit) =>
    request<WordView>(`/api/words/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),
  deleteWord: (id: number) => request<void>(`/api/words/${id}`, { method: 'DELETE' }),
  /** The CSV download link: the separator Excel expects in this locale, dates in this time zone. */
  csvUrl: () => {
    const decimalComma = (1.5).toLocaleString(navigator.language).includes(',');
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return `/api/words.csv?${new URLSearchParams({ sep: decimalComma ? 'semicolon' : 'comma', tz })}`;
  },
  /** Lecciones: how each lesson is going; setting off to practise one; marking it by hand. */
  lessons: (signal?: AbortSignal) => request<LessonsResponse>('/api/lessons', { signal }),
  startLesson: (lesson: ReadyLesson) => request<LessonsResponse>(`/api/lessons/${lesson}/start`, { method: 'POST' }),
  markLesson: (lesson: ReadyLesson, passed: boolean) =>
    request<LessonsResponse>(`/api/lessons/${lesson}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passed }),
    }),
  /** The usage panel, for the administrator (task 5.4), with days in this browser's time zone. */
  usage: (signal?: AbortSignal) =>
    request<UsageResponse>(`/api/admin/usage?offset=${-new Date().getTimezoneOffset()}`, { signal }),
  /** Everything Lacuna keeps about the user, as one JSON file (task 5.1). */
  accountUrl: () => '/api/account.json',
  /** Deletes the account for good, Claude's access included (task 5.1). */
  deleteAccount: () =>
    request<void>('/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'delete my account' }),
    }),
  saveSettings: (input: SettingsInput) =>
    request<UserSettings>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
};
