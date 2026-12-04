// Signed cookies, keyed off SESSION_SECRET (32+ random characters; rotating it signs everyone out):
// - the dashboard session, which says which user is signed in;
// - a short-lived cookie that carries the Google sign-in state between /auth/google/start and the callback.

import { asUserId, type UserId } from './deck';
import { base64UrlDecode, base64UrlEncode } from './google';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const FLOW_MAX_AGE = 60 * 10; // 10 minutes to finish signing in with Google

/**
 * Over HTTPS: __Host- cookies (Secure, this host only). Over plain http://localhost (local dev) Safari
 * refuses Secure cookies, so local dev uses plain ones; production is always HTTPS.
 */
function cookieFor(request: Request, base: string): { name: string; attributes: string } {
  const url = new URL(request.url);
  const localHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return localHttp
    ? { name: base, attributes: 'Path=/; HttpOnly; SameSite=Lax' }
    : { name: `__Host-${base}`, attributes: 'Path=/; HttpOnly; Secure; SameSite=Lax' };
}

function readCookie(request: Request, name: string): string | undefined {
  return request.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

async function key(secret: string | undefined): Promise<CryptoKey> {
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET is not set (32+ characters).');
  const material = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`lacuna-session:${secret}`));
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(secret: string | undefined, payload: string): Promise<string> {
  return base64UrlEncode(new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), new TextEncoder().encode(payload))));
}

/** crypto.subtle.verify compares in constant time. */
async function verify(secret: string | undefined, payload: string, signature: string): Promise<boolean> {
  try {
    return await crypto.subtle.verify('HMAC', await key(secret), base64UrlDecode(signature), new TextEncoder().encode(payload));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Dashboard session

/** User ids are UUIDs or 'owner': no dots, so they can sit in the dot-separated cookie value. */
const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Cookie value: `<userId>.<expires>.<hmac(userId.expires)>`. */
export async function sessionCookie(request: Request, secret: string | undefined, userId: UserId): Promise<string> {
  if (!USER_ID.test(userId)) throw new Error('Unexpected user id format.');
  const { name, attributes } = cookieFor(request, 'lacuna_session');
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`;
  return `${name}=${payload}.${await sign(secret, payload)}; Max-Age=${SESSION_MAX_AGE}; ${attributes}`;
}

export function clearedSessionCookie(request: Request): string {
  const { name, attributes } = cookieFor(request, 'lacuna_session');
  return `${name}=; Max-Age=0; ${attributes}`;
}

/** The signed-in user, or null when there is no valid, unexpired session cookie. */
export async function sessionUser(request: Request, secret: string | undefined): Promise<UserId | null> {
  const value = readCookie(request, cookieFor(request, 'lacuna_session').name);
  const [userId, expires, sig] = value?.split('.') ?? [];
  if (!userId || !USER_ID.test(userId) || !expires || !/^\d+$/.test(expires) || !sig) return null;
  if (Number(expires) < Date.now() / 1000) return null;
  return (await verify(secret, `${userId}.${expires}`, sig)) ? asUserId(userId) : null;
}

// ---------------------------------------------------------------------------------------------
// Google sign-in flow

export interface GoogleFlow {
  state: string;
  codeVerifier: string;
  nonce: string;
  /** Same-origin path to go back to afterwards: the dashboard, or the /authorize page that sent us. */
  returnTo: string;
}

export async function googleFlowCookie(request: Request, secret: string | undefined, flow: GoogleFlow): Promise<string> {
  const { name, attributes } = cookieFor(request, 'lacuna_google');
  const payload = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify({ ...flow, exp: Math.floor(Date.now() / 1000) + FLOW_MAX_AGE })),
  );
  return `${name}=${payload}.${await sign(secret, payload)}; Max-Age=${FLOW_MAX_AGE}; ${attributes}`;
}

export function clearedGoogleFlowCookie(request: Request): string {
  const { name, attributes } = cookieFor(request, 'lacuna_google');
  return `${name}=; Max-Age=0; ${attributes}`;
}

export async function readGoogleFlow(request: Request, secret: string | undefined): Promise<GoogleFlow | null> {
  const value = readCookie(request, cookieFor(request, 'lacuna_google').name);
  const [payload, sig] = value?.split('.') ?? [];
  if (!payload || !sig || !(await verify(secret, payload, sig))) return null;
  try {
    const flow = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))) as GoogleFlow & { exp: number };
    return flow.exp >= Date.now() / 1000 ? flow : null;
  } catch {
    return null;
  }
}

/** Only same-origin paths: "/..." but not "//host" or "/\host", which browsers treat as other sites. */
export function safeReturnPath(value: string | null | undefined): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/';
}

// ---------------------------------------------------------------------------------------------
// Owner password (kept as a fallback until Google sign-in is live everywhere; unset it to turn it off)

/** Constant-time password check (both sides hashed to the same length first). */
export async function passwordMatches(given: string, expected: string | undefined): Promise<boolean> {
  if (!expected || expected.length < 12) return false;
  const [a, b] = await Promise.all(
    [given, expected].map(async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))),
  );
  let diff = 0;
  for (let i = 0; i < a!.length; i++) diff |= a![i]! ^ b![i]!;
  return diff === 0;
}

/** Slow down password guessing a little; the password itself should be long and random. */
export const guessDelay = () => new Promise((resolve) => setTimeout(resolve, 1500));
