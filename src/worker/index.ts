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
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https: http://localhost:* http://127.0.0.1:*; frame-ancestors 'none'",
  );
  headers.set('Cache-Control', 'no-store');
  return new Response(layout(body), { status, headers });
}

function message(text: string): string {
  return `<h1>Lacuna</h1><p>${escape(text)}</p>`;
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

function layout(body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lacuna</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { max-width: 26rem; margin: 12vh auto; padding: 0 1.25rem; line-height: 1.5; }
  h1 { font-size: 1.4rem; }
  label { display: block; margin: 1.25rem 0; }
  input[type=password] { display: block; width: 100%; box-sizing: border-box; margin-top: .35rem; padding: .7rem; font-size: 1rem; border-radius: .5rem; border: 1px solid #8888; }
  .actions { display: flex; gap: .75rem; }
  button { padding: .7rem 1.2rem; font-size: 1rem; border-radius: .5rem; border: 0; background: #2563eb; color: white; cursor: pointer; }
  button.secondary { background: transparent; color: inherit; border: 1px solid #8888; }
  .warn { padding: .75rem; border-radius: .5rem; background: #f59e0b22; }
  a.button { display: inline-block; padding: .7rem 1.2rem; border-radius: .5rem; background: #2563eb; color: white; text-decoration: none; font-weight: 500; }
  .account a { margin-left: .25rem; }
  details { margin: 1rem 0; }
  summary { cursor: pointer; color: #888; }
  form.cancel { margin-top: 1.5rem; }
</style></head><body>${body}</body></html>`;
}
