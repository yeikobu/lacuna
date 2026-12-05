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
import { asUserId, Deck, OWNER_ID, type UserId } from './deck';
import { createServer } from './mcp';
import { allowAttempt, RETRY_AFTER_SECONDS } from './ratelimit';
import { isMedia, withRanges } from './ranges';
import { guessDelay, passwordMatches, sessionUser } from './session';
import { getSettings, getUser, type UserRow } from './users';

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
  /** The built React app. */
  ASSETS: Fetcher;
}

/** What a Claude connection's access token carries, set when the user approves on /authorize. */
interface TokenProps {
  userId: string;
}

/** The one public origin; www.lacuna-app.com redirects here. */
const CANONICAL_HOST = 'lacuna-app.com';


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
    // A fresh server per request: stateless, so nothing has to live between calls.
    return createMcpHandler(() => createServer(deck, user.settings), { route: '/mcp' })(request, env, ctx);
  },
};

const APP_SECTION = /^\/app\/(palabras|progreso|conectar|ajustes)\/?$/;

const site = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/authorize') return authorize(request, env);
    // Someone already signed in who opens the home page goes straight to their dashboard.
    if (url.pathname === '/' && (await sessionUser(request, env.SESSION_SECRET))) {
      return new Response(null, { status: 302, headers: { Location: '/app/', 'Cache-Control': 'no-store' } });
    }
    // Everything that isn't sign-in or the API is a page: the landing (/), the dashboard (/app/), or 404.html.
    const handled = (await handleAuth(request, env)) ?? (await handleApi(request, env));
    if (handled) return handled;
    // The dashboard's sections have their own addresses (src/client/lib/router.tsx): all are the same page.
    if (APP_SECTION.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/app/', url), request));
    const asset = await env.ASSETS.fetch(request);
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

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname === `www.${CANONICAL_HOST}`) {
      url.hostname = CANONICAL_HOST;
      return Response.redirect(url.toString(), 301); // keeps path and query
    }
    return providerFor(url.origin).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;

// ---------------------------------------------------------------------------------------------
// /authorize: connect a client (Claude) to the signed-in user's deck.
// GET shows who is signed in (or a "Continue with Google" button); POST approves or cancels.

async function authorize(request: Request, env: Env): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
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
      const body = consentPage(details, consent.handle, { user, googleStart, password: Boolean(env.OWNER_PASSWORD) });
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
      if (!env.OWNER_PASSWORD) return page(message('Password sign-in is turned off. Continue with Google.'), 400);
      if (!(await allowAttempt(env.LOGIN_LIMITER, request, 'authorize'))) {
        const headers = new Headers({ 'Retry-After': String(RETRY_AFTER_SECONDS) });
        return page(passwordForm(handle, '<p class="warn">Too many attempts. Wait a minute and try again.</p>'), 429, headers);
      }
      if (!(await passwordMatches(String(form.get('password') ?? ''), env.OWNER_PASSWORD))) {
        // The handle is consumed only on approval, so the same form can be tried again.
        await guessDelay();
        return page(passwordForm(handle, '<p class="warn">Wrong password. Try again.</p>'), 401);
      }
      userId = OWNER_ID;
    } else {
      userId = await sessionUser(request, env.SESSION_SECRET);
      if (!userId) return page(message('Your session expired. Go back to the app and connect again.'), 401);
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
    if (error instanceof CimdFetchError) return page(message('This app could not be verified.'), 400);
    throw error;
  }
}

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(body: string, status: number, headers = new Headers()): Response {
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Frame-Options', 'DENY');
  // form-action also governs where a submitted form may be redirected: approving sends the browser back to
  // the client's redirect URI (https://claude.ai/..., or a local app on localhost), so allow those targets.
  headers.set(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self' https: http://localhost:* http://127.0.0.1:*; frame-ancestors 'none'",
  );
  headers.set('Cache-Control', 'no-store');
  return new Response(layout(body), { status, headers });
}

function message(text: string): string {
  return `<p>${escape(text)}</p>`;
}

function consentPage(
  details: ConsentDescription,
  handle: string,
  options: { user: UserRow | null; googleStart: string | null; password: boolean },
): string {
  const name = escape(details.clientName);
  const origin = details.clientDomain
    ? `Published by <strong>${escape(details.clientDomain)}</strong>.`
    : 'This app registered itself; its name is not verified.';
  const loopback = details.redirectIsLoopback
    ? '<p class="warn">This sends access to an app on your computer. Continue only if you just started connecting from it.</p>'
    : '';
  const intro = `
<h1>Connect ${name}?</h1>
<p>${name} wants to read and change your Lacuna vocabulary deck. ${origin}
Access will be sent to <strong>${escape(details.redirectHost)}</strong>.</p>
${loopback}`;

  const { user, googleStart, password } = options;
  if (user) {
    const who = escape(user.email ?? user.name ?? 'your account');
    return `${intro}
<p class="account">Signed in as <strong>${who}</strong>.${
      googleStart ? ` <a href="${escape(googleStart)}">Use another Google account</a>` : ''
    }</p>
<form method="post" action="/authorize">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <div class="actions">
    <button name="decision" value="approve" autofocus>Connect</button>
    <button name="decision" value="deny" class="secondary">Cancel</button>
  </div>
</form>`;
  }

  const google = googleStart
    ? `<p><a class="button" href="${escape(googleStart)}">Continue with Google</a></p>`
    : '';
  const fallback = password
    ? `<details${googleStart ? '' : ' open'}><summary>Owner password</summary>${passwordForm(handle)}</details>`
    : '';
  const cancel = `<form method="post" action="/authorize" class="cancel">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <button name="decision" value="deny" class="secondary">Cancel</button>
</form>`;
  return `${intro}${google}${fallback}${cancel}`;
}

function passwordForm(handle: string, notice = ''): string {
  return `${notice}
<form method="post" action="/authorize">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <label>Password <input type="password" name="password" autocomplete="current-password" autofocus></label>
  <div class="actions">
    <button name="decision" value="approve">Connect</button>
    <button name="decision" value="deny" class="secondary" formnovalidate>Cancel</button>
  </div>
</form>`;
}

/**
 * The page Claude opens to connect (consent, sign-in, errors). It follows the app's design language
 * (AGENTS.md, "Design language"; values from src/client/tokens.css and brand.css), copied inline because
 * this page is served by the Worker under a strict CSP rather than built by Vite.
 */
function layout(body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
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
</style></head><body><main>
<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2370cd"/><rect x="9" y="6" width="5.5" height="13" rx="2" fill="#fff"/><rect x="9" y="20.5" width="5.5" height="5.5" rx="2" fill="#f47230"/><rect x="16" y="20.5" width="8.5" height="5.5" rx="2" fill="#fff"/></svg>Lacuna</div>
${body}
</main></body></html>`;
}
