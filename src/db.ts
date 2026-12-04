import { humanInterval, newCard, parseCard, reviewCard, STATE_NAMES, type RatingValue } from './srs';

export interface WordRow {
  id: number;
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

export interface WordFields {
  term: string;
  meaning: string;
  translation?: string | undefined;
  example?: string | undefined;
  context?: string | undefined;
  kind?: string | undefined;
  notes?: string | undefined;
}

/** "Run out of " and "run  OUT of" are the same entry. */
export function termKey(term: string): string {
  return term.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** What tools return: only the fields that help in a conversation, nulls dropped. */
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

function compact<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== null && v !== undefined && v !== ''),
  ) as Partial<T>;
}

export async function getWord(db: D1Database, id: number): Promise<WordRow | null> {
  return db.prepare('SELECT * FROM words WHERE id = ?').bind(id).first<WordRow>();
}

export async function findByTerm(db: D1Database, term: string): Promise<WordRow | null> {
  return db.prepare('SELECT * FROM words WHERE term_key = ?').bind(termKey(term)).first<WordRow>();
}

export async function addWord(
  db: D1Database,
  fields: WordFields,
): Promise<{ row: WordRow; created: boolean }> {
  const existing = await findByTerm(db, fields.term);
  if (existing) return { row: existing, created: false };

  const now = new Date();
  const card = await newCard(now);
  const row = await db
    .prepare(
      `INSERT INTO words (term, term_key, meaning, translation, example, context, kind, notes,
                          srs, state, due_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (term_key) DO NOTHING
       RETURNING *`,
    )
    .bind(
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
  const winner = await findByTerm(db, fields.term);
  if (!winner) throw new Error('Could not save the word.');
  return { row: winner, created: false };
}

export async function practiceQueue(db: D1Database, limit: number, newLimit: number) {
  const now = Date.now();
  const due = await db
    .prepare(
      `SELECT * FROM words WHERE suspended = 0 AND state != 0 AND due_at <= ?
       ORDER BY due_at ASC LIMIT ?`,
    )
    .bind(now, limit)
    .all<WordRow>();
  const fresh = await db
    .prepare(`SELECT * FROM words WHERE suspended = 0 AND state = 0 ORDER BY created_at ASC LIMIT ?`)
    .bind(newLimit)
    .all<WordRow>();
  const counts = await db
    .prepare(
      `SELECT
         SUM(CASE WHEN state != 0 AND due_at <= ?1 THEN 1 ELSE 0 END) AS due,
         SUM(CASE WHEN state = 0 THEN 1 ELSE 0 END) AS new
       FROM words WHERE suspended = 0`,
    )
    .bind(now)
    .first<{ due: number | null; new: number | null }>();
  return {
    due_total: counts?.due ?? 0,
    new_total: counts?.new ?? 0,
    reviews: due.results.map((row) => present(row, now)),
    new_words: fresh.results.map((row) => present(row, now)),
  };
}

export async function recordReview(
  db: D1Database,
  id: number,
  rating: RatingValue,
  mode: 'recognition' | 'production',
  note: string | undefined,
) {
  const row = await getWord(db, id);
  if (!row) return null;
  const now = new Date();
  const { card, revlog } = await reviewCard(parseCard(row.srs), rating, now);
  const updated = await db.batch([
    db
      .prepare(
        `UPDATE words SET srs = ?, state = ?, due_at = ?, updated_at = ?
         WHERE id = ? AND updated_at = ? RETURNING *`,
      )
      .bind(JSON.stringify(card), card.state, card.dueAt.getTime(), now.getTime(), id, row.updated_at),
    db
      .prepare(
        `INSERT INTO reviews (word_id, rating, mode, note, reviewed_at, revlog)
         SELECT ?, ?, ?, ?, ?, ? WHERE changes() = 1`,
      )
      .bind(id, rating, mode, note?.trim() || null, now.getTime(), JSON.stringify(revlog)),
  ]);
  const saved = updated[0]?.results[0] as WordRow | undefined;
  if (!saved) throw new Error('The word changed while it was being reviewed. Try again.');
  return { word: present(saved, now.getTime()), next_review: humanInterval(now, card.dueAt) };
}

const EDITABLE = ['term', 'meaning', 'translation', 'example', 'context', 'kind', 'notes'] as const;

export async function updateWord(
  db: D1Database,
  id: number,
  patch: Partial<WordFields> & { suspended?: boolean | undefined },
) {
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
  if (sets.length === 0) return getWord(db, id);
  sets.push('updated_at = ?');
  values.push(Date.now());
  return db
    .prepare(`UPDATE words SET ${sets.join(', ')} WHERE id = ? RETURNING *`)
    .bind(...values, id)
    .first<WordRow>();
}

export async function deleteWord(db: D1Database, id: number): Promise<boolean> {
  const result = await db.batch([
    db.prepare('DELETE FROM reviews WHERE word_id = ?').bind(id),
    db.prepare('DELETE FROM words WHERE id = ?').bind(id),
  ]);
  return (result[1]?.meta.changes ?? 0) > 0;
}

export async function searchWords(db: D1Database, query: string | undefined, limit: number) {
  const rows = query?.trim()
    ? await db
        .prepare(
          `SELECT * FROM words
           WHERE term LIKE ?1 ESCAPE '\\' OR meaning LIKE ?1 ESCAPE '\\'
              OR translation LIKE ?1 ESCAPE '\\' OR example LIKE ?1 ESCAPE '\\'
           ORDER BY updated_at DESC LIMIT ?2`,
        )
        .bind(`%${query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`, limit)
        .all<WordRow>()
    : await db.prepare('SELECT * FROM words ORDER BY created_at DESC LIMIT ?').bind(limit).all<WordRow>();
  const now = Date.now();
  return rows.results.map((row) => present(row, now));
}

export async function stats(db: D1Database) {
  const now = Date.now();
  const day = 86_400_000;
  const totals = await db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN state = 0 THEN 1 ELSE 0 END) AS new,
              SUM(CASE WHEN state IN (1, 3) THEN 1 ELSE 0 END) AS learning,
              SUM(CASE WHEN state = 2 THEN 1 ELSE 0 END) AS review,
              SUM(CASE WHEN state != 0 AND due_at <= ?1 AND suspended = 0 THEN 1 ELSE 0 END) AS due_now,
              SUM(suspended) AS suspended,
              SUM(CASE WHEN created_at >= ?2 THEN 1 ELSE 0 END) AS added_last_7_days
       FROM words`,
    )
    .bind(now, now - 7 * day)
    .first();
  const reviews = await db
    .prepare(
      `SELECT SUM(CASE WHEN reviewed_at >= ?1 THEN 1 ELSE 0 END) AS last_24h,
              SUM(CASE WHEN reviewed_at >= ?2 THEN 1 ELSE 0 END) AS last_7_days,
              ROUND(100.0 * SUM(CASE WHEN rating > 1 AND reviewed_at >= ?3 THEN 1 ELSE 0 END)
                    / NULLIF(SUM(CASE WHEN reviewed_at >= ?3 THEN 1 ELSE 0 END), 0)) AS success_rate_30_days
       FROM reviews`,
    )
    .bind(now - day, now - 7 * day, now - 30 * day)
    .first();
  const hardest = await db
    .prepare(
      `SELECT w.term, COUNT(*) AS forgotten FROM reviews r JOIN words w ON w.id = r.word_id
       WHERE r.rating = 1 GROUP BY r.word_id ORDER BY forgotten DESC, MAX(r.reviewed_at) DESC LIMIT 5`,
    )
    .all();
  return { words: zeros(totals), reviews: zeros(reviews, ['success_rate_30_days']), hardest_words: hardest.results };
}

/** SUM over no rows is NULL; report counts as 0, but keep "no data" for rates. */
function zeros(row: Record<string, unknown> | null, keepNull: string[] = []) {
  return Object.fromEntries(
    Object.entries(row ?? {}).map(([key, value]) => [key, value ?? (keepNull.includes(key) ? null : 0)]),
  );
}
