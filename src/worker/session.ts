// Browser session for the dashboard: one signed cookie that says which user is signed in. The signing
// key comes from OWNER_PASSWORD, so changing the password signs every browser out.

import { asUserId, type UserId } from './deck';

const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/**
 * Over HTTPS: a __Host- cookie (Secure, this host only). Over plain http://localhost (local dev)
 * Safari refuses Secure cookies, so local dev uses a plain cookie; production is always HTTPS.
 */
function cookieFor(request: Request): { name: string; attributes: string } {
  const url = new URL(request.url);
  const localHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return localHttp
    ? { name: 'vocab_session', attributes: 'Path=/; HttpOnly; SameSite=Lax' }
    : { name: '__Host-vocab_session', attributes: 'Path=/; HttpOnly; Secure; SameSite=Lax' };
}

async function key(password: string): Promise<CryptoKey> {
  const material = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`vocab-session:${password}`));
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);

/** User ids are UUIDs or 'owner': no dots, so they can sit in the dot-separated cookie value. */
const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Cookie value: `<userId>.<expires>.<hmac(userId.expires)>`. */
export async function sessionCookie(request: Request, password: string, userId: UserId): Promise<string> {
  if (!USER_ID.test(userId)) throw new Error('Unexpected user id format.');
  const { name, attributes } = cookieFor(request);
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  const sig = toHex(await crypto.subtle.sign('HMAC', await key(password), new TextEncoder().encode(payload)));
  return `${name}=${payload}.${sig}; Max-Age=${MAX_AGE}; ${attributes}`;
}

export function clearedCookie(request: Request): string {
  const { name, attributes } = cookieFor(request);
  return `${name}=; Max-Age=0; ${attributes}`;
}

/** The signed-in user, or null when there is no valid, unexpired session cookie. */
export async function sessionUser(request: Request, password: string | undefined): Promise<UserId | null> {
  if (!password) return null;
  const { name } = cookieFor(request);
  const value = request.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
  const [userId, expires, sig] = value?.split('.') ?? [];
  if (!userId || !USER_ID.test(userId) || !expires || !/^\d+$/.test(expires) || !sig) return null;
  if (Number(expires) < Date.now() / 1000) return null;
  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify(
    'HMAC',
    await key(password),
    fromHex(sig),
    new TextEncoder().encode(`${userId}.${expires}`),
  );
  return valid ? asUserId(userId) : null;
}

/** Constant-time password check (both sides hashed to the same length first). */
export async function passwordMatches(given: string, expected: string | undefined): Promise<boolean> {
  if (!expected || expected.length < 12) throw new Error('OWNER_PASSWORD is not set (12+ characters).');
  const [a, b] = await Promise.all(
    [given, expected].map(
      async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
    ),
  );
  let diff = 0;
  for (let i = 0; i < a!.length; i++) diff |= a![i]! ^ b![i]!;
  return diff === 0;
}

/** Slow down password guessing a little; the password itself should be long and random. */
export const guessDelay = () => new Promise((resolve) => setTimeout(resolve, 1500));
