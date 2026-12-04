// Browser session for the dashboard: one signed cookie, keyed off OWNER_PASSWORD,
// so changing the password signs every browser out.

const COOKIE = '__Host-vocab_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

async function key(password: string): Promise<CryptoKey> {
  const material = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`vocab-session:${password}`));
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);

export async function sessionCookie(password: string): Promise<string> {
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const sig = toHex(await crypto.subtle.sign('HMAC', await key(password), new TextEncoder().encode(expires)));
  return `${COOKIE}=${expires}.${sig}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearedCookie(): string {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export async function hasSession(request: Request, password: string | undefined): Promise<boolean> {
  if (!password) return false;
  const value = request.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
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
