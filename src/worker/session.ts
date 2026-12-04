// Browser session for the dashboard: one signed cookie, keyed off OWNER_PASSWORD,
// so changing the password signs every browser out.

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

export async function sessionCookie(request: Request, password: string): Promise<string> {
  const { name, attributes } = cookieFor(request);
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const sig = toHex(await crypto.subtle.sign('HMAC', await key(password), new TextEncoder().encode(expires)));
  return `${name}=${expires}.${sig}; Max-Age=${MAX_AGE}; ${attributes}`;
}

export function clearedCookie(request: Request): string {
  const { name, attributes } = cookieFor(request);
  return `${name}=; Max-Age=0; ${attributes}`;
}

export async function hasSession(request: Request, password: string | undefined): Promise<boolean> {
  if (!password) return false;
  const { name } = cookieFor(request);
  const value = request.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
  const [expires, sig] = value?.split('.') ?? [];
  if (!expires || !sig || !/^\d+$/.test(expires) || Number(expires) < Date.now() / 1000) return false;
  // crypto.subtle.verify compares in constant time.
  return crypto.subtle.verify('HMAC', await key(password), fromHex(sig), new TextEncoder().encode(expires));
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
