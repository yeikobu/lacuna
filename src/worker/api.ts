import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import type { AuthOptions, LessonsResponse, MeResponse, WordFilter } from '../shared/types';
import { isReady } from '../shared/lessons';
import { KNOWN_ASSISTANTS } from '../shared/assistants';
import { accountExport, deleteAccount } from './account';
import { Deck, view } from './deck';
import { allowAttempt, RETRY_AFTER_SECONDS } from './ratelimit';
import { clearedSessionCookie, guessDelay, passwordMatches, sessionCookie, sessionUser } from './session';
import { ensureOwner, getSettings, getUser, isAdmin, parseSettings, saveSettings } from './users';
import { usageReport } from './usage';
import { requestLocale } from '../shared/locale';
import { csvFilename, parseWordPatch, wordsCsv } from './words';

interface ApiEnv {
  DB: D1Database;
  SESSION_SECRET: string;
  LOGIN_LIMITER: RateLimit;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Optional fallback that signs in the owner; unset it to allow Google sign-in only. */
  OWNER_PASSWORD?: string;
  /** Set by the OAuth provider: whether Claude is connected (/api/me), and its access, revoked with the account. */
  OAUTH_PROVIDER?: Pick<OAuthHelpers, 'listUserGrants' | 'revokeGrant' | 'lookupClient'>;
}

/** JSON API for the React dashboard. Returns null for paths outside /api. */
export async function handleApi(request: Request, env: ApiEnv): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) return null;
  const route = `${request.method} ${url.pathname}`;

  // Every change must come from this site (SameSite=Lax already withholds the cookie from others).
  if (request.method !== 'GET' && request.method !== 'HEAD' && !sameOrigin(request)) return json({ error: 'forbidden' }, 403);

  if (route === 'GET /api/auth') {
    return json({ google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), password: Boolean(env.OWNER_PASSWORD) } satisfies AuthOptions);
  }

  if (route === 'POST /api/login') {
    if (!env.OWNER_PASSWORD) return json({ error: 'password_login_disabled' }, 404);
    if (!(await allowAttempt(env.LOGIN_LIMITER, request, 'login'))) {
      return json({ error: 'too_many_attempts' }, 429, { 'Retry-After': String(RETRY_AFTER_SECONDS) });
    }
    const body = (await request.json().catch(() => ({}))) as { password?: unknown };
    if (!(await passwordMatches(String(body.password ?? ''), env.OWNER_PASSWORD))) {
      await guessDelay();
      return json({ error: 'wrong_password' }, 401);
    }
    // The password signs in the owner only; everyone else signs in with Google.
    const cookie = await sessionCookie(request, env.SESSION_SECRET, await ensureOwner(env.DB));
    return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie } });
  }

  if (route === 'POST /api/logout') {
    return new Response(null, { status: 204, headers: { 'Set-Cookie': clearedSessionCookie(request) } });
  }

  const userId = await sessionUser(request, env.SESSION_SECRET);
  if (!userId) return json({ error: 'unauthorized' }, 401);
  const deck = new Deck(env.DB, userId);

  if (route === 'GET /api/me') {
    const [user, settings] = await Promise.all([getUser(env.DB, userId), getSettings(env.DB, userId)]);
    if (!user || !settings) return json({ error: 'unauthorized' }, 401); // the account was deleted
    return json({
      id: user.id,
      email: user.email,
      name: user.name,
      settings: settings.settings,
      needsSetup: !settings.saved,
      assistants: await connectedAssistants(env.OAUTH_PROVIDER, userId),
      admin: isAdmin(user),
    } satisfies MeResponse);
  }

  // The usage panel (task 5.4): counts across all users, for the administrator only.
  if (route === 'GET /api/admin/usage') {
    const user = await getUser(env.DB, userId);
    if (!user) return json({ error: 'unauthorized' }, 401);
    if (!isAdmin(user)) return json({ error: 'forbidden' }, 403);
    const offset = Number(url.searchParams.get('offset'));
    return json(await usageReport(env.DB, Number.isFinite(offset) && Math.abs(offset) <= 14 * 60 ? offset : 0));
  }

  if (route === 'PUT /api/settings') {
    if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
    const input = parseSettings(await request.json().catch(() => null));
    if (typeof input === 'string') return json({ error: 'invalid_settings', message: input }, 400);
    await saveSettings(env.DB, userId, input);
    return json((await getSettings(env.DB, userId))!.settings);
  }

  // Your data and your account (task 5.1): everything as one JSON file, or the account deleted with all of it.
  if (route === 'GET /api/account.json') {
    const data = await accountExport(env.DB, userId, env.OAUTH_PROVIDER);
    if (!data) return json({ error: 'unauthorized' }, 401);
    const day = new Date().toISOString().slice(0, 10);
    const name = requestLocale(request) === 'es' ? 'datos' : 'data';
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="lacuna-${name}-${day}.json"`,
        'Cache-Control': 'no-store',
      },
    });
  }
  if (route === 'DELETE /api/account') {
    // The dashboard asks first; the body says so, so no stray request can delete an account.
    const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
    if (body?.confirm !== 'delete my account') return json({ error: 'confirmation_required' }, 400);
    await deleteAccount(env.DB, userId, env.OAUTH_PROVIDER);
    return new Response(null, { status: 204, headers: { 'Set-Cookie': clearedSessionCookie(request), 'Cache-Control': 'no-store' } });
  }

  if (route === 'GET /api/stats') return json(await deck.dashboardStats());
  if (route === 'GET /api/words') {
    const status = url.searchParams.get('status') ?? '';
    const filter = (['new', 'learning', 'review', 'suspended', 'due'].includes(status) ? status : '') as WordFilter;
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
    return json(await deck.dashboardWords(q, filter));
  }
  // CSV of the whole deck (task 4.6). sep=semicolon for locales whose Excel expects it; tz for the dates.
  if (route === 'GET /api/words.csv') {
    const separator = url.searchParams.get('sep') === 'semicolon' ? ';' : ',';
    const timeZone = (url.searchParams.get('tz') ?? 'UTC').slice(0, 64);
    const locale = requestLocale(request);
    const csv = wordsCsv(await deck.exportRows(), { separator, timeZone, locale });
    const day = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${csvFilename(locale, day)}"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  // Lecciones: how each one is going; setting off to practise one; marking it passed (or not) by hand.
  if (route === 'GET /api/lessons') return json({ lessons: await deck.lessons.list() } satisfies LessonsResponse);
  const lessonRoute = /^(PUT|POST) \/api\/lessons\/([a-z]{1,40})(\/start)?$/.exec(route);
  if (lessonRoute) {
    const [, method, lesson, start] = lessonRoute;
    if (!isReady(lesson!) || (method === 'POST') !== Boolean(start)) return json({ error: 'not_found' }, 404);
    // A session can outlive its account: no rows for a user that no longer exists.
    if (!(await getUser(env.DB, userId))) return json({ error: 'unauthorized' }, 401);
    if (start) await deck.lessons.start(lesson);
    else {
      const body = (await request.json().catch(() => null)) as { passed?: unknown } | null;
      if (typeof body?.passed !== 'boolean') return json({ error: 'invalid_lesson' }, 400);
      await deck.lessons.mark(lesson, body.passed);
    }
    return json({ lessons: await deck.lessons.list() } satisfies LessonsResponse);
  }

  // One word: edit, pause or resume (PATCH) and delete (DELETE), task 4.5. Only the user's own words.
  const wordRoute = /^\/api\/words\/(\d{1,15})$/.exec(url.pathname);
  if (wordRoute && (request.method === 'PATCH' || request.method === 'DELETE')) {
    const id = Number(wordRoute[1]);
    const word = await deck.get(id);
    if (!word) return json({ error: 'not_found' }, 404);
    if (request.method === 'DELETE') {
      await deck.delete(id);
      return new Response(null, { status: 204 });
    }
    const patch = parseWordPatch(await request.json().catch(() => null));
    if (typeof patch === 'string') return json({ error: 'invalid_word', message: patch }, 400);
    if (patch.term) {
      const clash = await deck.findByTerm(patch.term);
      if (clash && clash.id !== id) return json({ error: 'duplicate_term', message: `"${clash.term}" is already saved.` }, 409);
    }
    const updated = await deck.update(id, patch);
    return updated ? json(view(updated)) : json({ error: 'not_found' }, 404);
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

/**
 * The AI assistants connected to a user (task 4.8): each OAuth grant names the client that holds it. Claude and
 * ChatGPT connect with a client metadata URL on their own domain; other assistants register a client with a
 * name. One entry per assistant, with its oldest connection. A failure here never breaks /api/me: it reads as
 * none connected.
 */
export async function connectedAssistants(
  oauth: Pick<OAuthHelpers, 'listUserGrants' | 'lookupClient'> | undefined,
  userId: string,
): Promise<MeResponse['assistants']> {
  if (!oauth) return [];
  try {
    const { items } = await oauth.listUserGrants(userId, { limit: 100 });
    const oldest = new Map<string, number>();
    for (const grant of items) {
      const name = await assistantName(oauth, grant.clientId);
      // Grants carry Unix seconds; keep milliseconds like the rest of the API.
      const since = grant.createdAt < 1e12 ? grant.createdAt * 1000 : grant.createdAt;
      oldest.set(name, Math.min(oldest.get(name) ?? Infinity, since));
    }
    return [...oldest].map(([name, since]) => ({ name, since })).sort((a, b) => a.since - b.since);
  } catch {
    return [];
  }
}

async function assistantName(oauth: Pick<OAuthHelpers, 'lookupClient'>, clientId: string): Promise<string> {
  let host = '';
  let path = '';
  let name = '';
  if (/^https:\/\//.test(clientId)) {
    const url = new URL(clientId);
    host = url.hostname;
    path = url.pathname;
  } else {
    name = (await oauth.lookupClient(clientId).catch(() => null))?.clientName ?? '';
  }
  return KNOWN_ASSISTANTS.find((a) => a.match(host, path, name))?.name ?? (name.trim().slice(0, 40) || host || 'MCP');
}
