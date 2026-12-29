import {
  AuthorizationError,
  CimdFetchError,
  OAuthProvider,
  type ConsentDescription,
  type OAuthHelpers,
} from '@cloudflare/workers-oauth-provider';
import { createMcpHandler } from 'agents/mcp/server';
import { handleApi } from './api';
import { handleAuth } from './auth';
import { asUserId, Deck, type UserId } from './deck';
import { READY, READY_LESSONS } from '../shared/lessons';
import {
  isLocale,
  localeCookie,
  localeFromAcceptLanguage,
  localeFromCookie,
  requestLocale,
  type Locale,
} from '../shared/locale';
import { fill, WORKER_COPY, type WorkerCopy } from './copy';
import { checkErrors, DEFAULT_ALERT_ERRORS, recordError } from './alerts';
import { limitsFrom } from './limits';
import { createServer } from './mcp';
import { allowAttempt, RETRY_AFTER_SECONDS } from './ratelimit';
import { isMedia, withRanges } from './ranges';
import { guessDelay, passwordMatches, sessionUser } from './session';
import { ensureOwner, getSettings, getUser, type UserRow } from './users';

export interface Env {
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  OAUTH_PROVIDER: OAuthHelpers;
  /** Signs the dashboard session and the Google sign-in cookie: 32+ random characters. */
  SESSION_SECRET: string;
  /** Google OAuth client ("Lacuna production" or "Lacuna dev"); the id is public, the secret is not. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** The email whose first Google sign-in claims the pre-multi-user deck. */
  OWNER_EMAIL?: string;
  /** Optional fallback that signs in the owner with a password; unset it for Google sign-in only. */
  OWNER_PASSWORD?: string;
  /** Password attempts per IP: see wrangler.jsonc. */
  LOGIN_LIMITER: RateLimit;
  /** MCP requests per user and minute (task 5.3): see wrangler.jsonc. */
  MCP_LIMITER?: RateLimit;
  /** Words a user may save in 24 hours and in all (task 5.3); defaults in src/worker/limits.ts. */
  LIMIT_WORDS_PER_DAY?: string;
  LIMIT_WORDS_TOTAL?: string;
  /** Alert emails (task 5.4): Email Routing's send_email binding, the address to write to (a verified
   *  destination, set as a secret so it stays out of git) and how many errors in 10 minutes trigger one. */
  ALERT_EMAIL?: SendEmail;
  ALERT_TO?: string;
  ALERT_ERRORS?: string;
  /** Where this Worker answers ("lacuna-app.com", "staging.lacuna-app.com"), for the alert email. */
  SITE?: string;
  /** The built React app. */
  ASSETS: Fetcher;
}

/** What a Claude connection's access token carries, set when the user approves on /authorize. */
interface TokenProps {
  userId: string;
}

/** The one public origin; www.lacuna-app.com redirects here. */
const CANONICAL_HOST = 'lacuna-app.com';
/** Where plain http is served as it is (wrangler and Vite dev). */
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);


const mcpApi = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // The OAuth provider verified the bearer token; its props say whose deck this is.
    const userId = (ctx.props as Partial<TokenProps> | undefined)?.userId;
    if (!userId) return Response.json({ error: 'invalid_token' }, { status: 401 });
    const id = asUserId(userId);
    // A token can outlive its user (deleted account): then it is no longer valid.
    const user = await getSettings(env.DB, id);
    if (!user) return Response.json({ error: 'invalid_token' }, { status: 401 });
    const deck = new Deck(env.DB, id);
    // Over the per-minute limit the request still gets answers, so Claude can tell the learner to wait.
    const overRequestLimit = env.MCP_LIMITER ? !(await env.MCP_LIMITER.limit({ key: `mcp:${id}` })).success : false;
    const options = { limits: limitsFrom(env), overRequestLimit };
    // A fresh server per request: stateless, so nothing has to live between calls.
    return createMcpHandler(() => createServer(deck, user.settings, options), { route: '/mcp' })(request, env, ctx);
  },
};

const LESSON_SLUGS = READY_LESSONS.map((id) => READY[id].slug).join('|');
const APP_SECTION = new RegExp(`^/app/(lecciones(/(${LESSON_SLUGS}))?|palabras|progreso|conectar|ajustes|uso)/?$`);

/**
 * The public pages in each language (task 4.7): the landing, the privacy policy and terms (task 5.2) and the help (task 6.6).
 * Spanish is the first of each pair, English the second.
 */
const PAGE_PAIRS: Record<Locale, string>[] = [
  { es: '/', en: '/en/' },
  { es: '/privacidad', en: '/en/privacy' },
  { es: '/terminos', en: '/en/terms' },
  { es: '/ayuda', en: '/en/help' },
];

function pageInPair(pathname: string): { pair: Record<Locale, string>; locale: Locale } | null {
  const path = pathname === '/en' ? '/en/' : pathname.replace(/\.html$/, '');
  for (const pair of PAGE_PAIRS) {
    if (pair.es === path) return { pair, locale: 'es' };
    if (pair.en === path) return { pair, locale: 'en' };
  }
  return null;
}

function redirect(location: string, headers: Record<string, string> = {}): Response {
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store', ...headers } });
}

/**
 * Which language of a public page to show. A language link (?lang=en) remembers the choice and goes to that
 * page. Otherwise a choice made before wins, and on a Spanish page a browser whose first language is not
 * Spanish goes to the English one. Visitors that send no language (search engines) stay where they are, so
 * both get indexed. Someone signed in who opens the landing goes straight to their dashboard.
 */
async function publicPage(request: Request, env: Env, url: URL, pair: Record<Locale, string>, current: Locale): Promise<Response> {
  const chosen = url.searchParams.get('lang');
  if (isLocale(chosen)) {
    const target = new URL(pair[chosen], url);
    for (const [key, value] of url.searchParams) if (key !== 'lang') target.searchParams.append(key, value);
    return redirect(target.pathname + target.search, { 'Set-Cookie': localeCookie(chosen, url.protocol === 'https:') });
  }
  if (pair.es === '/' && (await sessionUser(request, env.SESSION_SECRET))) return redirect('/app/');
  const cookie = localeFromCookie(request.headers.get('Cookie'));
  const wanted = cookie ?? (current === 'es' ? localeFromAcceptLanguage(request.headers.get('Accept-Language')) : null);
  const vary = { Vary: 'Cookie, Accept-Language' };
  if (wanted && wanted !== current) return redirect(pair[wanted] + url.search, vary);
  const page = await env.ASSETS.fetch(request);
  const response = new Response(page.body, page);
  response.headers.set('Vary', vary.Vary);
  return response;
}

const site = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/authorize') return authorize(request, env);
    const known = pageInPair(url.pathname);
    if (known && request.method === 'GET') return publicPage(request, env, url, known.pair, known.locale);
    // Everything that isn't sign-in or the API is a page: the landing, the dashboard (/app/), or a 404 page.
    const handled = (await handleAuth(request, env)) ?? (await handleApi(request, env));
    if (handled) return handled;
    // The dashboard's sections have their own addresses (src/client/lib/router.tsx): all are the same page.
    if (APP_SECTION.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/app/', url), request));
    const asset = await env.ASSETS.fetch(request);
    // A missing page answers in the learner's language: under /en/ the assets already serve en/404.html.
    if (asset.status === 404 && !url.pathname.startsWith('/en/') && requestLocale(request) === 'en') {
      const english = await env.ASSETS.fetch(new Request(new URL('/en/404', url), request));
      if (english.ok) return new Response(english.body, { status: 404, headers: english.headers });
    }
    return isMedia(url.pathname) ? withRanges(request, asset) : asset;
  },
};

// The resource URL must be this Worker's own origin, which is only known from a request.
const providers = new Map<string, OAuthProvider<Env>>();
function providerFor(origin: string): OAuthProvider<Env> {
  let provider = providers.get(origin);
  if (!provider) {
    provider = new OAuthProvider<Env>({
      apiRoute: '/mcp',
      apiHandler: mcpApi,
      defaultHandler: site,
      authorizeEndpoint: '/authorize',
      tokenEndpoint: '/token',
      clientRegistrationEndpoint: '/register',
      clientIdMetadataDocumentEnabled: true,
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin] },
      refreshTokenIdleTTL: 60 * 60 * 24 * 90, // stay connected while in use
    });
    providers.set(origin, provider);
  }
  return provider;
}

/** The scheduled tasks (task 5.4), as in wrangler.jsonc "triggers". */
const EVERY_10_MINUTES = '*/10 * * * *';
const DAILY = '17 4 * * *';
const PURGE_CURSOR_KEY = 'maintenance:purge-cursor';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    // Plain http (crawlers, old links) goes to https first: the OAuth provider only accepts an https origin
    // and throws on any other, which answered every http:// request with a 500. http stays on localhost.
    const insecure = url.protocol === 'http:' && !LOOPBACK_HOSTS.has(url.hostname);
    if (insecure || url.hostname === `www.${CANONICAL_HOST}`) {
      url.protocol = 'https:';
      if (url.hostname === `www.${CANONICAL_HOST}`) url.hostname = CANONICAL_HOST;
      return Response.redirect(url.toString(), 301); // keeps path and query
    }
    // Server errors are counted for the alert email (src/worker/alerts.ts), after the response is sent.
    try {
      const response = await providerFor(url.origin).fetch(request, env, ctx);
      if (response.status >= 500) ctx.waitUntil(recordError(env.DB));
      return response;
    } catch (error) {
      ctx.waitUntil(recordError(env.DB));
      throw error;
    }
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (controller.cron === EVERY_10_MINUTES) ctx.waitUntil(alertOnErrors(env));
    if (controller.cron === DAILY) ctx.waitUntil(purgeOAuthData(env));
  },
} satisfies ExportedHandler<Env>;

/** Emails the administrator if server errors went up (task 5.4). Without the binding or address, it only logs. */
async function alertOnErrors(env: Env): Promise<void> {
  const site = env.SITE ?? CANONICAL_HOST;
  const threshold = Number(env.ALERT_ERRORS) > 0 ? Number(env.ALERT_ERRORS) : DEFAULT_ALERT_ERRORS;
  const send = async (subject: string, text: string) => {
    if (!env.ALERT_EMAIL || !env.ALERT_TO) {
      console.warn(`Alert not emailed (no ALERT_EMAIL binding or ALERT_TO): ${subject}`);
      return;
    }
    await env.ALERT_EMAIL.send({ from: { name: 'Lacuna', email: `alertas@${CANONICAL_HOST}` }, to: env.ALERT_TO, subject, text });
  };
  const result = await checkErrors({ db: env.DB, kv: env.OAUTH_KV, send, threshold, site });
  if (result.sent) console.warn(`Alert raised: ${result.errors} server errors in 10 minutes.`);
}

/**
 * Removes expired and orphaned OAuth grants and tokens from KV, so it doesn't grow for ever (task 5.4). A
 * few batches a day, resuming where the last run stopped, to stay well within the subrequest limit.
 */
async function purgeOAuthData(env: Env): Promise<void> {
  const provider = providerFor(`https://${CANONICAL_HOST}`);
  let cursor = (await env.OAUTH_KV.get(PURGE_CURSOR_KEY)) ?? undefined;
  const totals = { grantsChecked: 0, grantsPurged: 0, tokensChecked: 0, tokensPurged: 0 };
  for (let batch = 0; batch < 4; batch++) {
    const result = await provider.purgeExpiredData(env, { batchSize: 50, ...(cursor ? { cursor } : {}) });
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += result[key];
    cursor = result.done ? undefined : result.cursor;
    if (!cursor) break;
  }
  if (cursor) await env.OAUTH_KV.put(PURGE_CURSOR_KEY, cursor);
  else await env.OAUTH_KV.delete(PURGE_CURSOR_KEY);
  console.log('OAuth purge:', JSON.stringify({ ...totals, done: !cursor }));
}

// ---------------------------------------------------------------------------------------------
// /authorize: connect a client (Claude) to the signed-in user's deck.
// GET shows who is signed in (or a "Continue with Google" button); POST approves or cancels.

async function authorize(request: Request, env: Env): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  const locale = requestLocale(request);
  const c = WORKER_COPY[locale];
  const page = (body: string, status: number, headers?: Headers) => htmlPage(body, status, locale, headers);
  try {
    if (request.method === 'GET') {
      const authRequest = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(authRequest);
      const consent = await oauth.beginConsent(authRequest);
      const userId = await sessionUser(request, env.SESSION_SECRET);
      const user = userId ? await getUser(env.DB, userId) : null;
      const url = new URL(request.url);
      const googleStart = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? `/auth/google/start?return=${encodeURIComponent(url.pathname + url.search)}`
        : null;
      const body = consentPage(c, details, consent.handle, { user, googleStart, password: Boolean(env.OWNER_PASSWORD) });
      return page(body, 200, consent.headers);
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    const form = await request.formData();
    const handle = String(form.get('handle') ?? '');
    if (form.get('decision') !== 'approve') {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }

    let userId: UserId | null;
    if (form.has('password')) {
      // Owner password fallback.
      if (!env.OWNER_PASSWORD) return page(message(c.passwordOff), 400);
      if (!(await allowAttempt(env.LOGIN_LIMITER, request, 'authorize'))) {
        const headers = new Headers({ 'Retry-After': String(RETRY_AFTER_SECONDS) });
        return page(passwordForm(c, handle, `<p class="warn">${escape(c.tooManyAttempts)}</p>`), 429, headers);
      }
      if (!(await passwordMatches(String(form.get('password') ?? ''), env.OWNER_PASSWORD))) {
        // The handle is consumed only on approval, so the same form can be tried again.
        await guessDelay();
        return page(passwordForm(c, handle, `<p class="warn">${escape(c.wrongPassword)}</p>`), 401);
      }
      userId = await ensureOwner(env.DB);
    } else {
      userId = await sessionUser(request, env.SESSION_SECRET);
      if (!userId) return page(message(c.sessionExpired), 401);
    }

    const approved = await oauth.approveConsent(request, handle);
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request,
      userId,
      metadata: {},
      scope: approved.request.scope,
      props: { userId } satisfies TokenProps,
    });
    approved.headers.set('Location', redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) {
      return Response.redirect(error.redirectTo, 302);
    }
    if (error instanceof AuthorizationError) return page(message(error.description), 400);
    if (error instanceof CimdFetchError) return page(message(c.unverifiable), 400);
    throw error;
  }
}

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function htmlPage(body: string, status: number, locale: Locale, headers = new Headers()): Response {
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Frame-Options', 'DENY');
  // form-action also governs where a submitted form may be redirected: approving sends the browser back to
  // the client's redirect URI (https://claude.ai/..., or a local app on localhost), so allow those targets.
  headers.set(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self' https: http://localhost:* http://127.0.0.1:*; frame-ancestors 'none'",
  );
  headers.set('Cache-Control', 'no-store');
  return new Response(layout(body, locale), { status, headers });
}

function message(text: string): string {
  return `<p>${escape(text)}</p>`;
}

function consentPage(
  c: WorkerCopy,
  details: ConsentDescription,
  handle: string,
  options: { user: UserRow | null; googleStart: string | null; password: boolean },
): string {
  const name = escape(details.clientName);
  const origin = details.clientDomain
    ? fill(escape(c.publishedBy), { domain: `<strong>${escape(details.clientDomain)}</strong>` })
    : escape(c.unverified);
  const loopback = details.redirectIsLoopback ? `<p class="warn">${escape(c.loopback)}</p>` : '';
  const intro = `
<h1>${escape(c.connectTitle(details.clientName))}</h1>
<p>${fill(escape(c.connectIntro), { name, origin, host: `<strong>${escape(details.redirectHost)}</strong>` })}</p>
${loopback}`;

  const { user, googleStart, password } = options;
  if (user) {
    const who = `<strong>${escape(user.email ?? user.name ?? c.yourAccount)}</strong>`;
    return `${intro}
<p class="account">${fill(escape(c.signedInAs), { who })}${
      googleStart ? ` <a href="${escape(googleStart)}">${escape(c.otherAccount)}</a>` : ''
    }</p>
<form method="post" action="/authorize">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <div class="actions">
    <button name="decision" value="approve" autofocus>${escape(c.connect)}</button>
    <button name="decision" value="deny" class="secondary">${escape(c.cancel)}</button>
  </div>
</form>`;
  }

  const google = googleStart
    ? `<p><a class="button" href="${escape(googleStart)}">${escape(c.continueWithGoogle)}</a></p>`
    : '';
  const fallback = password
    ? `<details${googleStart ? '' : ' open'}><summary>${escape(c.ownerPassword)}</summary>${passwordForm(c, handle)}</details>`
    : '';
  const cancel = `<form method="post" action="/authorize" class="cancel">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <button name="decision" value="deny" class="secondary">${escape(c.cancel)}</button>
</form>`;
  return `${intro}${google}${fallback}${cancel}`;
}

function passwordForm(c: WorkerCopy, handle: string, notice = ''): string {
  return `${notice}
<form method="post" action="/authorize">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <label>${escape(c.password)} <input type="password" name="password" autocomplete="current-password" autofocus></label>
  <div class="actions">
    <button name="decision" value="approve">${escape(c.connect)}</button>
    <button name="decision" value="deny" class="secondary" formnovalidate>${escape(c.cancel)}</button>
  </div>
</form>`;
}

/**
 * The page Claude opens to connect (consent, sign-in, errors). It follows the app's design language
 * (AGENTS.md, "Design language"; values from src/client/tokens.css and brand.css), copied inline because
 * this page is served by the Worker under a strict CSP rather than built by Vite.
 */
function layout(body: string, locale: Locale): string {
  const c = WORKER_COPY[locale];
  return `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Lacuna</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  @font-face { font-family: 'Bricolage Grotesque'; src: url('/fonts/bricolage-grotesque-latin.woff2') format('woff2'); font-weight: 600 800; font-display: swap; }
  :root { --page: #f9f9f9; --surface: #fff; --ink: #191919; --ink-2: #666; --border: rgba(11,11,11,.1); --wash: rgba(11,11,11,.04); --accent: #2370cd; --cta: #2370cd; }
  @media (prefers-color-scheme: dark) { :root { --page: #0b0b0b; --surface: #191919; --ink: #efefef; --ink-2: #9c9c9c; --border: rgba(255,255,255,.1); --wash: rgba(255,255,255,.05); --accent: #338ced; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--page); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
  main { max-width: 28rem; margin: 10vh auto; padding: 0 1.25rem; }
  .brand { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 28px; font: 700 20px/1 'Bricolage Grotesque', system-ui, sans-serif; letter-spacing: -0.01em; }
  .brand svg { width: 28px; height: 28px; flex: none; }
  h1 { font: 700 1.6rem/1.15 'Bricolage Grotesque', system-ui, sans-serif; letter-spacing: -0.02em; margin: 0 0 .75rem; text-wrap: balance; }
  p { margin: 0 0 1rem; color: var(--ink-2); text-wrap: pretty; }
  p strong { color: var(--ink); }
  a { color: var(--accent); text-underline-offset: .2em; }
  label { display: block; margin: 1.25rem 0; color: var(--ink-2); font-size: .9rem; }
  input[type=password] { display: block; width: 100%; margin-top: .35rem; padding: .7rem .8rem; font: inherit; color: inherit; background: var(--surface); border-radius: 10px; border: 1px solid var(--border); }
  .actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }
  button, a.button { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: .7rem 1.25rem; font: 600 1rem system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; border-radius: 10px; border: 0; background: var(--cta); color: #fff; text-decoration: none; cursor: pointer; transition: transform 150ms cubic-bezier(.23,1,.32,1), background-color 150ms ease; }
  button.secondary { background: var(--surface); color: var(--ink); box-shadow: inset 0 0 0 1px var(--border); }
  button:active, a.button:active { transform: scale(.97); }
  @media (hover: hover) and (pointer: fine) {
    button:hover, a.button:hover { transform: translateY(-1px); background: color-mix(in srgb, var(--cta) 86%, #000); }
    button.secondary:hover { background: var(--wash); }
  }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  .warn { padding: .75rem .9rem; border-radius: 10px; background: color-mix(in srgb, #f47230 14%, transparent); color: var(--ink); }
  .account a { margin-left: .25rem; }
  details { margin: 1.25rem 0; }
  summary { cursor: pointer; color: var(--ink-2); }
  form.cancel { margin-top: 1.25rem; }
  .legal { margin-top: 2.5rem; font-size: .85rem; }
  .legal a { color: var(--ink-2); text-decoration: none; }
  .legal a:hover { text-decoration: underline; text-decoration-thickness: 1px; }
</style></head><body><main>
<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2370cd"/><rect x="9" y="6" width="5.5" height="13" rx="2" fill="#fff"/><rect x="9" y="20.5" width="5.5" height="5.5" rx="2" fill="#f47230"/><rect x="16" y="20.5" width="8.5" height="5.5" rx="2" fill="#fff"/></svg>Lacuna</div>
${body}
<p class="legal"><a href="${c.privacyPath}">${escape(c.privacy)}</a> · <a href="${c.termsPath}">${escape(c.terms)}</a></p>
</main></body></html>`;
}
