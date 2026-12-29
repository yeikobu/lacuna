// JSON contracts between the Worker's /api routes and the React app.

import type { LessonProgress } from './lessons';

export type WordStatus = 'new' | 'learning' | 'review' | 'suspended';
export type WordFilter = '' | WordStatus | 'due';

export interface StatsResponse {
  /** Server time (epoch ms): the client buckets days in its own timezone relative to it. */
  now: number;
  counts: Record<'total' | 'new' | 'learning' | 'review' | 'suspended' | 'due_now', number>;
  /** Reviews of the last ~400 days: time and rating (1 again … 4 easy). */
  reviews: { t: number; r: number }[];
  /** Due times of active words due within the next 15 days (overdue included). */
  upcoming: number[];
  hardest: { term: string; forgotten: number }[];
  /** When a lesson was practised, over the same ~400 days. */
  lessons: number[];
}

export interface WordView {
  id: number;
  term: string;
  kind: string | null;
  meaning: string;
  translation: string | null;
  example: string | null;
  context: string | null;
  notes: string | null;
  status: WordStatus;
  dueAt: number;
  reps: number;
  lapses: number;
  createdAt: number;
}

/** What the dashboard can change in a word (task 4.5). Only the fields given change. */
export interface WordEdit {
  term?: string;
  kind?: string;
  meaning?: string;
  translation?: string;
  example?: string;
  context?: string;
  notes?: string;
  suspended?: boolean;
}

export interface WordsResponse {
  now: number;
  words: WordView[];
  /** True when more words matched than were returned. */
  truncated: boolean;
}

/** Lecciones: the lessons this user has started. Any other has not been. */
export interface LessonsResponse {
  lessons: LessonProgress[];
}

/** Which sign-in methods this server offers. */
export interface AuthOptions {
  google: boolean;
  /** The owner's password fallback, while OWNER_PASSWORD is set. */
  password: boolean;
}

/** The signed-in user. The owner may have no email until they first sign in with Google. */
export interface MeResponse {
  id: string;
  email: string | null;
  name: string | null;
  settings: UserSettings;
  /** True until the user has saved their settings once: the dashboard shows the welcome screen. */
  needsSetup: boolean;
  /**
   * The AI assistants connected to this account (task 4.8), one per name, oldest first: Claude, ChatGPT, or the
   * name another assistant registered with. Empty when none is connected. `since` is in milliseconds.
   */
  assistants: { name: string; since: number }[];
  /** The administrator (the owner account) also sees the usage panel (task 5.4). */
  admin: boolean;
}

/** The usage panel (task 5.4): counts only, across all users, day by day in the viewer's time zone. */
export interface UsageResponse {
  totals: { users: number; words: number; reviews: number; activeLast7Days: number };
  /** The last 30 days, oldest first; `date` is YYYY-MM-DD. Active: saved or reviewed a word that day. */
  days: { date: string; newUsers: number; active: number; words: number; reviews: number }[];
}

// ---------------------------------------------------------------------------------------------
// Per-user settings (task 4.1)

/** Native languages offered in 1.0 (BCP 47). Names come from Intl.DisplayNames in the UI. */
export const NATIVE_LANGUAGES = [
  'es', 'pt', 'fr', 'it', 'de', 'ca', 'nl', 'pl', 'ru', 'uk', 'tr', 'ar', 'hi', 'zh', 'ja', 'ko', 'vi', 'id',
] as const;
export type NativeLanguage = (typeof NATIVE_LANGUAGES)[number];

/** Languages one can learn. Only English in 1.0; stored per user so others can be added later. */
export const TARGET_LANGUAGES = ['en'] as const;
export type TargetLanguage = (typeof TARGET_LANGUAGES)[number];

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type Level = (typeof LEVELS)[number];

export const NEW_PER_DAY = { min: 0, max: 20, default: 5 } as const;

export interface UserSettings {
  nativeLanguage: NativeLanguage | null;
  targetLanguage: TargetLanguage;
  level: Level | null;
  /** New words Claude introduces per 24 hours. Saving words is never limited. */
  newPerDay: number;
}

/** What PUT /api/settings accepts: every field is required, so a saved setting is always complete. */
export interface SettingsInput {
  nativeLanguage: NativeLanguage;
  level: Level;
  newPerDay: number;
}
