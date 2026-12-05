// Sign in with Google: /auth/google/start sends the browser to Google, /auth/google/callback brings it back,
// signs the user in (dashboard session cookie) and returns to where they started: the dashboard, or the
// /authorize page of a Claude connection.

import { exchangeGoogleCode, GoogleSignInError, googleAuthUrl, pkceChallenge, randomToken, type GoogleConfig } from './google';
import {
  clearedGoogleFlowCookie,
  googleFlowCookie,
  readGoogleFlow,
  safeReturnPath,
  sessionCookie,
} from './session';
import { userForGoogle } from './users';
import { requestLocale, type Locale } from '../shared/locale';
import { WORKER_COPY } from './copy';

export interface AuthEnv {
  DB: D1Database;
  SESSION_SECRET: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** The email whose first Google sign-in claims the pre-multi-user deck ('owner'). */
  OWNER_EMAIL?: string;
}

export const GOOGLE_CALLBACK_PATH = '/auth/google/callback';

/** Handles /auth/google/*; null for other paths. `fetchImpl` lets tests stand in for Google. */
export async function handleAuth(request: Request, env: AuthEnv, fetchImpl: typeof fetch = fetch): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== '/auth/google/start' && url.pathname !== GOOGLE_CALLBACK_PATH) return null;
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const locale = requestLocale(request);
  const c = WORKER_COPY[locale];
  const notice = (text: string, status: number, headers?: Headers) => noticePage(locale, text, status, headers);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return notice(c.googleNotConfigured, 503);
  }
  const config: GoogleConfig = {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: `${url.origin}${GOOGLE_CALLBACK_PATH}`,
  };

  if (url.pathname === '/auth/google/start') {
    const flow = {
      state: randomToken(),
      codeVerifier: randomToken(48),
      nonce: randomToken(16),
      returnTo: safeReturnPath(url.searchParams.get('return')),
    };
    const location = googleAuthUrl(config, {
      state: flow.state,
      nonce: flow.nonce,
      codeChallenge: await pkceChallenge(flow.codeVerifier),
    });
    const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', await googleFlowCookie(request, env.SESSION_SECRET, flow));
    return new Response(null, { status: 302, headers });
  }

  // Callback
  const flow = await readGoogleFlow(request, env.SESSION_SECRET);
  if (!flow || url.searchParams.get('state') !== flow.state) {
    return notice(c.signInLinkExpired, 400);
  }
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', clearedGoogleFlowCookie(request));

  const code = url.searchParams.get('code');
  if (!code) {
    // The person cancelled on Google's screen: go back to where they were.
    headers.set('Location', flow.returnTo);
    return new Response(null, { status: 302, headers });
  }

  try {
    const identity = await exchangeGoogleCode(config, { code, codeVerifier: flow.codeVerifier, nonce: flow.nonce }, fetchImpl);
    const userId = await userForGoogle(env.DB, identity, env.OWNER_EMAIL);
    headers.append('Set-Cookie', await sessionCookie(request, env.SESSION_SECRET, userId));
    headers.set('Location', flow.returnTo);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    if (error instanceof GoogleSignInError) {
      console.warn('Google sign-in failed:', error.message);
      return notice(c.googleFailed, 400, headers);
    }
    throw error;
  }
}

function noticePage(locale: Locale, text: string, status: number, headers = new Headers()): Response {
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
  const safe = text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return new Response(
    `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lacuna</title><style>:root{color-scheme:light dark;font-family:system-ui,sans-serif}body{max-width:26rem;margin:12vh auto;padding:0 1.25rem;line-height:1.5}</style>
<h1>Lacuna</h1><p>${safe}</p><p><a href="/">${WORKER_COPY[locale].backToLacuna}</a></p>`,
    { status, headers },
  );
}
