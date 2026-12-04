import type { WordFilter } from '../shared/types';
import { Deck, OWNER_ID } from './deck';
import { allowAttempt, RETRY_AFTER_SECONDS } from './ratelimit';
import { clearedCookie, guessDelay, passwordMatches, sessionCookie, sessionUser } from './session';

interface ApiEnv {
  DB: D1Database;
  OWNER_PASSWORD: string;
  LOGIN_LIMITER: RateLimit;
}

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
    // The password signs in the owner; Google sign-in (task 2.2) will sign in everyone else.
    const cookie = await sessionCookie(request, env.OWNER_PASSWORD, OWNER_ID);
    return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie } });
  }

  if (route === 'POST /api/logout') {
    return new Response(null, { status: 204, headers: { 'Set-Cookie': clearedCookie(request) } });
  }

  const userId = await sessionUser(request, env.OWNER_PASSWORD);
  if (!userId) return json({ error: 'unauthorized' }, 401);
  const deck = new Deck(env.DB, userId);

  if (route === 'GET /api/stats') return json(await deck.dashboardStats());
  if (route === 'GET /api/words') {
    const status = url.searchParams.get('status') ?? '';
    const filter = (['new', 'learning', 'review', 'suspended', 'due'].includes(status) ? status : '') as WordFilter;
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
    return json(await deck.dashboardWords(q, filter));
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
