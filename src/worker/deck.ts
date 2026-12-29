// All access to words and reviews goes through a Deck: one user's vocabulary.
//
// A Deck can only be built with a UserId, and every query below filters by it, so there is no way to
// read or change another user's rows by forgetting a WHERE clause. Keep all SQL on words and reviews in
// this file; review any new query for `user_id = ?` before merging.

import { Lessons } from './lessons';
import type { StatsResponse, WordFilter, WordStatus, WordView, WordsResponse } from '../shared/types';
import { humanInterval, newCard, parseCard, reviewCard, STATE_NAMES, type RatingValue } from './srs';

/** A user's id, only obtainable from a verified identity (OAuth token props or a signed session). */
import type { ExportRow } from './words';

export type UserId = string & { readonly __brand: 'UserId' };

/** For identities already verified by the caller: token props, signed session cookies, tests. */
export const asUserId = (id: string): UserId => id as UserId;

/** The user that owns the pre-multi-user deck (see migrations/0002_users.sql). */
export const OWNER_ID = asUserId('owner');

export interface WordRow {
  id: number;
  user_id: string;
  term: string;
  term_key: string;
  meaning: string;
  translation: string | null;
  example: string | null;
  context: string | null;
  kind: string | null;
  notes: string | null;
  srs: string;
  state: number;
  due_at: number;
  suspended: number;
  created_at: number;
  updated_at: number;
}

export interface ReviewRow {
  id: number;
  user_id: string;
  word_id: number;
  rating: number;
  mode: string;
  note: string | null;
  reviewed_at: number;
  revlog: string;
}

export interface WordFields {
  term: string;
  meaning: string;
  translation?: string | undefined;
  example?: string | undefined;
  context?: string | undefined;
  kind?: string | undefined;
  notes?: string | undefined;
}

const DAY = 86_400_000;
const EDITABLE = ['term', 'meaning', 'translation', 'example', 'context', 'kind', 'notes'] as const;
const DASHBOARD_WORD_LIMIT = 300;

/** "Run out of " and "run  OUT of" are the same entry. */
export function termKey(term: string): string {
  return term.trim().toLowerCase().replace(/\s+/g, ' ');
}

const likePattern = (q: string) => `%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export class Deck {
  /** The same user's lessons (src/worker/lessons.ts). */
  readonly lessons: Lessons;

  constructor(
    private readonly db: D1Database,
    readonly userId: UserId,
  ) {
    this.lessons = new Lessons(db, userId);
  }

  // ----------------------------------------------------------------------------------------------
  // Single words

  get(id: number): Promise<WordRow | null> {
    return this.db.prepare('SELECT * FROM words WHERE id = ? AND user_id = ?').bind(id, this.userId).first<WordRow>();
  }

  findByTerm(term: string): Promise<WordRow | null> {
    return this.db
      .prepare('SELECT * FROM words WHERE term_key = ? AND user_id = ?')
      .bind(termKey(term), this.userId)
      .first<WordRow>();
  }

  async add(fields: WordFields): Promise<{ row: WordRow; created: boolean }> {
    const existing = await this.findByTerm(fields.term);
    if (existing) return { row: existing, created: false };

    const now = new Date();
    const card = await newCard(now);
    const row = await this.db
      .prepare(
        `INSERT INTO words (user_id, term, term_key, meaning, translation, example, context, kind, notes,
                            srs, state, due_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (user_id, term_key) DO NOTHING
         RETURNING *`,
      )
      .bind(
        this.userId,
        fields.term.trim(),
        termKey(fields.term),
        fields.meaning.trim(),
        fields.translation?.trim() || null,
        fields.example?.trim() || null,
        fields.context?.trim() || null,
        fields.kind ?? null,
        fields.notes?.trim() || null,
        JSON.stringify(card),
        card.state,
        card.dueAt.getTime(),
        now.getTime(),
        now.getTime(),
      )
      .first<WordRow>();
    if (row) return { row, created: true };
    // Lost a race with an identical insert: return the winner.
    const winner = await this.findByTerm(fields.term);
    if (!winner) throw new Error('Could not save the word.');
    return { row: winner, created: false };
  }

  async review(id: number, rating: RatingValue, mode: 'recognition' | 'production', note: string | undefined) {
    const row = await this.get(id);
    if (!row) return null;
    const now = new Date();
    const { card, revlog } = await reviewCard(parseCard(row.srs), rating, now);
    const updated = await this.db.batch([
      this.db
        .prepare(
          `UPDATE words SET srs = ?, state = ?, due_at = ?, updated_at = ?
           WHERE id = ? AND user_id = ? AND updated_at = ? RETURNING *`,
        )
        .bind(JSON.stringify(card), card.state, card.dueAt.getTime(), now.getTime(), id, this.userId, row.updated_at),
      this.db
        .prepare(
          `INSERT INTO reviews (user_id, word_id, rating, mode, note, reviewed_at, revlog)
           SELECT ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1`,
        )
        .bind(this.userId, id, rating, mode, note?.trim() || null, now.getTime(), JSON.stringify(revlog)),
    ]);
    const saved = updated[0]?.results[0] as WordRow | undefined;
    if (!saved) throw new Error('The word changed while it was being reviewed. Try again.');
    return { word: present(saved, now.getTime()), next_review: humanInterval(now, card.dueAt) };
  }

  async update(id: number, patch: Partial<WordFields> & { suspended?: boolean | undefined }): Promise<WordRow | null> {
    const sets: string[] = [];
    const values: (string | number | null)[] = [];
    for (const field of EDITABLE) {
      const value = patch[field];
      if (value === undefined) continue;
      sets.push(`${field} = ?`);
      values.push(value.trim() || null);
      if (field === 'term') {
        sets.push('term_key = ?');
        values.push(termKey(value));
      }
    }
    if (patch.suspended !== undefined) {
      sets.push('suspended = ?');
      values.push(patch.suspended ? 1 : 0);
    }
    if (sets.length === 0) return this.get(id);
    sets.push('updated_at = ?');
    values.push(Date.now());
    return this.db
      .prepare(`UPDATE words SET ${sets.join(', ')} WHERE id = ? AND user_id = ? RETURNING *`)
      .bind(...values, id, this.userId)
      .first<WordRow>();
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.batch([
      this.db.prepare('DELETE FROM reviews WHERE word_id = ? AND user_id = ?').bind(id, this.userId),
      this.db.prepare('DELETE FROM words WHERE id = ? AND user_id = ?').bind(id, this.userId),
    ]);
    return (result[1]?.meta.changes ?? 0) > 0;
  }

  // ----------------------------------------------------------------------------------------------
  // Lists for the MCP tools

  /**
   * How many more new words may be introduced now: the user's daily setting minus the words whose first
   * review happened in the last 24 hours. Saving words is never limited; only bringing them into practice.
   */
  async newWordsLeft(now = Date.now()): Promise<number> {
    const row = await this.db
      .prepare(
        `SELECT u.new_per_day - (
           SELECT COUNT(*) FROM (
             SELECT word_id FROM reviews WHERE user_id = ?1 GROUP BY word_id HAVING MIN(reviewed_at) >= ?2
           )
         ) AS remaining FROM users u WHERE u.id = ?1`,
      )
      .bind(this.userId, now - DAY)
      .first<{ remaining: number }>();
    return Math.max(0, row?.remaining ?? 0);
  }

  async practiceQueue(limit: number, newLimit: number) {
    const now = Date.now();
    const newWordsLeft = await this.newWordsLeft(now);
    const [due, fresh, counts] = await this.db.batch([
      this.db
        .prepare(
          `SELECT * FROM words WHERE user_id = ? AND suspended = 0 AND state != 0 AND due_at <= ?
           ORDER BY due_at ASC LIMIT ?`,
        )
        .bind(this.userId, now, limit),
      this.db
        .prepare(`SELECT * FROM words WHERE user_id = ? AND suspended = 0 AND state = 0 ORDER BY created_at ASC LIMIT ?`)
        .bind(this.userId, Math.min(newLimit, newWordsLeft)),
      this.db
        .prepare(
          `SELECT
             COALESCE(SUM(CASE WHEN state != 0 AND due_at <= ?2 THEN 1 END), 0) AS due,
             COALESCE(SUM(CASE WHEN state = 0 THEN 1 END), 0) AS new
           FROM words WHERE user_id = ?1 AND suspended = 0`,
        )
        .bind(this.userId, now),
    ]);
    const totals = counts!.results[0] as { due: number; new: number };
    return {
      due_total: totals.due,
      new_total: totals.new,
      new_words_left_today: newWordsLeft,
      reviews: (due!.results as unknown as WordRow[]).map((row) => present(row, now)),
      new_words: (fresh!.results as unknown as WordRow[]).map((row) => present(row, now)),
    };
  }

  async search(query: string | undefined, limit: number) {
    const rows = query?.trim()
      ? await this.db
          .prepare(
            `SELECT * FROM words
             WHERE user_id = ?1
               AND (term LIKE ?2 ESCAPE '\\' OR meaning LIKE ?2 ESCAPE '\\'
                    OR translation LIKE ?2 ESCAPE '\\' OR example LIKE ?2 ESCAPE '\\')
             ORDER BY updated_at DESC LIMIT ?3`,
          )
          .bind(this.userId, likePattern(query), limit)
          .all<WordRow>()
      : await this.db
          .prepare('SELECT * FROM words WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
          .bind(this.userId, limit)
          .all<WordRow>();
    const now = Date.now();
    return rows.results.map((row) => present(row, now));
  }

  async stats() {
    const now = Date.now();
    const [totals, reviews, hardest] = await this.db.batch([
      this.db
        .prepare(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN state = 0 THEN 1 ELSE 0 END) AS new,
                  SUM(CASE WHEN state IN (1, 3) THEN 1 ELSE 0 END) AS learning,
                  SUM(CASE WHEN state = 2 THEN 1 ELSE 0 END) AS review,
                  SUM(CASE WHEN state != 0 AND due_at <= ?2 AND suspended = 0 THEN 1 ELSE 0 END) AS due_now,
                  SUM(suspended) AS suspended,
                  SUM(CASE WHEN created_at >= ?3 THEN 1 ELSE 0 END) AS added_last_7_days
           FROM words WHERE user_id = ?1`,
        )
        .bind(this.userId, now, now - 7 * DAY),
      this.db
        .prepare(
          `SELECT SUM(CASE WHEN reviewed_at >= ?2 THEN 1 ELSE 0 END) AS last_24h,
                  SUM(CASE WHEN reviewed_at >= ?3 THEN 1 ELSE 0 END) AS last_7_days,
                  ROUND(100.0 * SUM(CASE WHEN rating > 1 AND reviewed_at >= ?4 THEN 1 ELSE 0 END)
                        / NULLIF(SUM(CASE WHEN reviewed_at >= ?4 THEN 1 ELSE 0 END), 0)) AS success_rate_30_days
           FROM reviews WHERE user_id = ?1`,
        )
        .bind(this.userId, now - DAY, now - 7 * DAY, now - 30 * DAY),
      this.hardestQuery(),
    ]);
    return {
      words: zeros(totals!.results[0] as Record<string, unknown>),
      reviews: zeros(reviews!.results[0] as Record<string, unknown>, ['success_rate_30_days']),
      hardest_words: hardest!.results,
    };
  }

  // ----------------------------------------------------------------------------------------------
  // Dashboard API

  async dashboardStats(): Promise<StatsResponse> {
    const now = Date.now();
    const [counts, reviews, upcoming, hardest, lessons] = await this.db.batch([
      this.db
        .prepare(
          `SELECT COUNT(*) AS total,
                  COALESCE(SUM(CASE WHEN suspended = 0 AND state = 0 THEN 1 END), 0) AS new,
                  COALESCE(SUM(CASE WHEN suspended = 0 AND state IN (1, 3) THEN 1 END), 0) AS learning,
                  COALESCE(SUM(CASE WHEN suspended = 0 AND state = 2 THEN 1 END), 0) AS review,
                  COALESCE(SUM(suspended), 0) AS suspended,
                  COALESCE(SUM(CASE WHEN suspended = 0 AND state != 0 AND due_at <= ?2 THEN 1 END), 0) AS due_now
           FROM words WHERE user_id = ?1`,
        )
        .bind(this.userId, now),
      this.db
        .prepare('SELECT reviewed_at AS t, rating AS r FROM reviews WHERE user_id = ? AND reviewed_at >= ? ORDER BY reviewed_at')
        .bind(this.userId, now - 400 * DAY),
      this.db
        .prepare('SELECT due_at AS t FROM words WHERE user_id = ? AND suspended = 0 AND state != 0 AND due_at < ?')
        .bind(this.userId, now + 15 * DAY),
      this.hardestQuery(),
      this.lessons.practisedSinceStatement(now - 400 * DAY),
    ]);
    return {
      now,
      counts: counts!.results[0] as StatsResponse['counts'],
      reviews: reviews!.results as StatsResponse['reviews'],
      upcoming: (upcoming!.results as { t: number }[]).map((row) => row.t),
      hardest: hardest!.results as StatsResponse['hardest'],
      lessons: (lessons!.results as { t: number }[]).map((row) => row.t),
    };
  }

  async dashboardWords(q: string, filter: WordFilter): Promise<WordsResponse> {
    const now = Date.now();
    // ?1 user, ?2 search pattern, ?3 now: always bound, so the numbering never shifts.
    const where = ['user_id = ?1'];
    if (q) {
      where.push(`(term LIKE ?2 ESCAPE '\\' OR meaning LIKE ?2 ESCAPE '\\' OR translation LIKE ?2 ESCAPE '\\'
                   OR example LIKE ?2 ESCAPE '\\' OR context LIKE ?2 ESCAPE '\\')`);
    }
    if (filter) where.push(FILTER_SQL[filter]);
    const { results } = await this.db
      .prepare(`SELECT * FROM words WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ?4`)
      .bind(this.userId, likePattern(q), now, DASHBOARD_WORD_LIMIT + 1)
      .all<WordRow>();
    return {
      now,
      words: results.slice(0, DASHBOARD_WORD_LIMIT).map(view),
      truncated: results.length > DASHBOARD_WORD_LIMIT,
    };
  }

  /** Every word with its last review, oldest first: the CSV export (task 4.6). */
  async exportRows(): Promise<ExportRow[]> {
    const { results } = await this.db
      .prepare(
        `SELECT w.*, (SELECT MAX(r.reviewed_at) FROM reviews r WHERE r.word_id = w.id AND r.user_id = ?1) AS last_reviewed_at
         FROM words w WHERE w.user_id = ?1 ORDER BY w.created_at, w.id`,
      )
      .bind(this.userId)
      .all<WordRow & { last_reviewed_at: number | null }>();
    return results.map((row) => {
      const v = view(row);
      return { ...v, lastReviewedAt: row.last_reviewed_at };
    });
  }

  /** Words saved in the last 24 hours and in all: what the usage limits count (task 5.3). */
  async wordCounts(now = Date.now()): Promise<{ lastDay: number; total: number }> {
    const row = await this.db
      .prepare('SELECT COUNT(*) AS total, SUM(created_at >= ?) AS last_day FROM words WHERE user_id = ?')
      .bind(now - DAY, this.userId)
      .first<{ total: number; last_day: number | null }>();
    return { lastDay: row?.last_day ?? 0, total: row?.total ?? 0 };
  }

  /** Every row of this user's words and reviews, as stored: the data download (task 5.1). */
  async exportAll(): Promise<{ words: WordRow[]; reviews: ReviewRow[] }> {
    const [words, reviews] = await this.db.batch([
      this.db.prepare('SELECT * FROM words WHERE user_id = ? ORDER BY id').bind(this.userId),
      this.db.prepare('SELECT * FROM reviews WHERE user_id = ? ORDER BY id').bind(this.userId),
    ]);
    return { words: (words?.results ?? []) as WordRow[], reviews: (reviews?.results ?? []) as ReviewRow[] };
  }

  /**
   * The statements that delete all of this user's reviews and words, to run in one batch with the deletion
   * of the user itself (task 5.1), so an account is never left half deleted.
   */
  deleteAllStatements(): D1PreparedStatement[] {
    return [
      this.db.prepare('DELETE FROM reviews WHERE user_id = ?').bind(this.userId),
      this.db.prepare('DELETE FROM words WHERE user_id = ?').bind(this.userId),
    ];
  }

  private hardestQuery() {
    return this.db
      .prepare(
        `SELECT w.term, COUNT(*) AS forgotten FROM reviews r JOIN words w ON w.id = r.word_id
         WHERE r.user_id = ?1 AND w.user_id = ?1 AND r.rating = 1
         GROUP BY r.word_id ORDER BY forgotten DESC, MAX(r.reviewed_at) DESC LIMIT 5`,
      )
      .bind(this.userId);
  }
}

const FILTER_SQL: Record<Exclude<WordFilter, ''>, string> = {
  new: 'suspended = 0 AND state = 0',
  learning: 'suspended = 0 AND state IN (1, 3)',
  review: 'suspended = 0 AND state = 2',
  suspended: 'suspended = 1',
  due: 'suspended = 0 AND state != 0 AND due_at <= ?3',
};

/** What MCP tools return: only the fields that help in a conversation, nulls dropped. */
export function present(row: WordRow, now = Date.now()) {
  const card = parseCard(row.srs);
  return compact({
    id: row.id,
    term: row.term,
    meaning: row.meaning,
    translation: row.translation,
    example: row.example,
    context: row.context,
    kind: row.kind,
    notes: row.notes,
    status: row.suspended ? 'suspended' : STATE_NAMES[row.state] ?? 'unknown',
    times_reviewed: card.reps,
    times_forgotten: card.lapses || undefined,
    next_review: row.state === 0 ? undefined : humanInterval(new Date(now), new Date(row.due_at)),
  });
}

/** What the dashboard shows for a word. */
export function view(row: WordRow): WordView {
  const card = parseCard(row.srs);
  const status: WordStatus = row.suspended ? 'suspended' : row.state === 0 ? 'new' : row.state === 2 ? 'review' : 'learning';
  return {
    id: row.id,
    term: row.term,
    kind: row.kind,
    meaning: row.meaning,
    translation: row.translation,
    example: row.example,
    context: row.context,
    notes: row.notes,
    status,
    dueAt: row.due_at,
    reps: card.reps,
    lapses: card.lapses,
    createdAt: row.created_at,
  };
}

function compact<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null && v !== undefined && v !== '')) as Partial<T>;
}

/** SUM over no rows is NULL; report counts as 0, but keep "no data" for rates. */
function zeros(row: Record<string, unknown> | undefined, keepNull: string[] = []) {
  return Object.fromEntries(
    Object.entries(row ?? {}).map(([key, value]) => [key, value ?? (keepNull.includes(key) ? null : 0)]),
  );
}
