// JSON contracts between the Worker's /api routes and the React app.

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

export interface WordsResponse {
  now: number;
  words: WordView[];
  /** True when more words matched than were returned. */
  truncated: boolean;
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
}
