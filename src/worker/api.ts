import type { StatsResponse, WordFilter, WordStatus, WordView, WordsResponse } from '../shared/types';
import type { WordRow } from './db';
import { allowAttempt, RETRY_AFTER_SECONDS } from './ratelimit';
import { clearedCookie, guessDelay, hasSession, passwordMatches, sessionCookie } from './session';
import { parseCard } from './srs';

interface ApiEnv {
  DB: D1Database;
  OWNER_PASSWORD: string;
  LOGIN_LIMITER: RateLimit;
}

const WORD_LIMIT = 300;

/** JSON API for the React dashboard. Returns null for paths outside /api. */
export async function handleApi(request: Request, env: ApiEnv): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) return null;
  const route = `${request.method} ${url.pathname}`;

  if (request.method === 'POST' && !sameOrigin(request)) return json({ error: 'forbidden' }, 403);

  if (route === 'POST /api/login') {
    if (!(await allowAttempt(env.LOGIN_LIMITER, request, 'login'))) {
      return json({ error: 'too_many_attempts' }, 429, { 'Retry-After': String(RETRY_AFTER_SECONDS) });
    }
    const body = (await request.json().catch(() => ({}))) as { password?: unknown };
    if (!(await passwordMatches(String(body.password ?? ''), env.OWNER_PASSWORD))) {
      await guessDelay();
      return json({ error: 'wrong_password' }, 401);
    }
    return new Response(null, { status: 204, headers: { 'Set-Cookie': await sessionCookie(request, env.OWNER_PASSWORD) } });
  }

  if (route === 'POST /api/logout') {
    return new Response(null, { status: 204, headers: { 'Set-Cookie': clearedCookie(request) } });
  }

  if (!(await hasSession(request, env.OWNER_PASSWORD))) return json({ error: 'unauthorized' }, 401);

  if (route === 'GET /api/stats') return json(await stats(env.DB));
  if (route === 'GET /api/words') {
    const status = url.searchParams.get('status') ?? '';
    const filter = (['new', 'learning', 'review', 'suspended', 'due'].includes(status) ? status : '') as WordFilter;
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
    return json(await words(env.DB, q, filter));
  }
  return json({ error: 'not_found' }, 404);
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

/** Browsers always send Origin on POST; refuse other sites (SameSite=Lax already withholds the cookie). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

// ---------------------------------------------------------------------------------------------

async function stats(db: D1Database): Promise<StatsResponse> {
  const now = Date.now();
  const day = 86_400_000;
  const [counts, reviews, upcoming, hardest] = await db.batch([
    db.prepare(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state = 0 THEN 1 END), 0) AS new,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state IN (1, 3) THEN 1 END), 0) AS learning,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state = 2 THEN 1 END), 0) AS review,
              COALESCE(SUM(suspended), 0) AS suspended,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state != 0 AND due_at <= ?1 THEN 1 END), 0) AS due_now
       FROM words`,
    ).bind(now),
    db.prepare('SELECT reviewed_at AS t, rating AS r FROM reviews WHERE reviewed_at >= ? ORDER BY reviewed_at')
      .bind(now - 400 * day),
    db.prepare('SELECT due_at AS t FROM words WHERE suspended = 0 AND state != 0 AND due_at < ?')
      .bind(now + 15 * day),
    db.prepare(
      `SELECT w.term, COUNT(*) AS forgotten FROM reviews r JOIN words w ON w.id = r.word_id
       WHERE r.rating = 1 GROUP BY r.word_id ORDER BY forgotten DESC, MAX(r.reviewed_at) DESC LIMIT 5`,
    ),
  ]);
  return {
    now,
    counts: counts!.results[0] as StatsResponse['counts'],
    reviews: reviews!.results as StatsResponse['reviews'],
    upcoming: (upcoming!.results as { t: number }[]).map((row) => row.t),
    hardest: hardest!.results as StatsResponse['hardest'],
  };
}

const FILTER_SQL: Record<Exclude<WordFilter, ''>, string> = {
  new: 'suspended = 0 AND state = 0',
  learning: 'suspended = 0 AND state IN (1, 3)',
  review: 'suspended = 0 AND state = 2',
  suspended: 'suspended = 1',
  due: 'suspended = 0 AND state != 0 AND due_at <= ?2',
};

async function words(db: D1Database, q: string, filter: WordFilter): Promise<WordsResponse> {
  const now = Date.now();
  const where: string[] = [];
  if (q) {
    where.push(`(term LIKE ?1 ESCAPE '\\' OR meaning LIKE ?1 ESCAPE '\\' OR translation LIKE ?1 ESCAPE '\\'
                 OR example LIKE ?1 ESCAPE '\\' OR context LIKE ?1 ESCAPE '\\')`);
  }
  if (filter) where.push(FILTER_SQL[filter]);
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  // Numbered parameters: bind exactly as many as the highest index used.
  const params = filter === 'due' ? [pattern, now] : q ? [pattern] : [];
  const { results } = await db
    .prepare(
      `SELECT * FROM words ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY created_at DESC LIMIT ${WORD_LIMIT + 1}`,
    )
    .bind(...params)
    .all<WordRow>();
  return {
    now,
    words: results.slice(0, WORD_LIMIT).map(view),
    truncated: results.length > WORD_LIMIT,
  };
}

function view(row: WordRow): WordView {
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
