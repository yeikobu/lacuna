// Sign in with Google (task 2.2): the id_token checks, how a Google account maps to a Lacuna user, and the
// whole browser flow start → Google → callback → signed-in dashboard, with Google stood in by a fake fetch.

import { readdirSync, readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { handleApi } from '../src/worker/api';
import { handleAuth } from '../src/worker/auth';
import { base64UrlEncode, GoogleSignInError, readIdToken } from '../src/worker/google';
import { userForGoogle } from '../src/worker/users';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const SECRET = 'google-test-session-secret-0123456789abcd';
const OWNER_EMAIL = 'Owner@Example.com';

let proxy: Awaited<ReturnType<typeof getPlatformProxy>>;
let db: D1Database;

async function migrate(database: D1Database) {
  for (const file of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/--.*$/gm, '');
    for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
      await database.prepare(statement).run();
    }
  }
}

/** An unsigned JWT with these claims: enough, since the token is only trusted when it comes from Google over TLS. */
function idToken(claims: Record<string, unknown>): string {
  const part = (value: unknown) => base64UrlEncode(new TextEncoder().encode(JSON.stringify(value)));
  return `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.signature`;
}

const validClaims = (overrides: Record<string, unknown> = {}) => ({
  iss: 'https://accounts.google.com',
  aud: CLIENT_ID,
  exp: Math.floor(Date.now() / 1000) + 3600,
  nonce: 'the-nonce',
  sub: 'google-sub-1',
  email: 'Someone@Example.com',
  email_verified: true,
  name: 'Someone',
  ...overrides,
});

beforeAll(async () => {
  proxy = await getPlatformProxy({ configPath: 'wrangler.jsonc', persist: false });
  db = (proxy.env as { DB: D1Database }).DB;
  await migrate(db);
}, 60_000);

afterAll(async () => {
  await proxy?.dispose();
});

describe('readIdToken', () => {
  const expected = { clientId: CLIENT_ID, nonce: 'the-nonce' };

  it('accepts a valid token and normalises the email', () => {
    expect(readIdToken(idToken(validClaims()), expected)).toEqual({
      sub: 'google-sub-1',
      email: 'someone@example.com',
      name: 'Someone',
    });
  });

  it.each([
    ['another app', { aud: 'other-client' }],
    ['another issuer', { iss: 'https://evil.example' }],
    ['an expired token', { exp: Math.floor(Date.now() / 1000) - 10 }],
    ['a different nonce', { nonce: 'replayed' }],
    ['an unverified email', { email_verified: false }],
    ['no account id', { sub: '' }],
  ])('rejects %s', (_, overrides) => {
    expect(() => readIdToken(idToken(validClaims(overrides)), expected)).toThrow(GoogleSignInError);
  });

  it('rejects garbage', () => {
    expect(() => readIdToken('not-a-jwt', expected)).toThrow(GoogleSignInError);
  });
});

describe('userForGoogle', () => {
  beforeEach(async () => {
    await db.batch([
      db.prepare("DELETE FROM users WHERE id != 'owner'"),
      db.prepare("UPDATE users SET google_sub = NULL, email = NULL, name = NULL WHERE id = 'owner'"),
    ]);
  });

  it("gives the owner's email the pre-multi-user deck, once", async () => {
    const owner = await userForGoogle(db, { sub: 'sub-owner', email: 'owner@example.com', name: 'Owner' }, OWNER_EMAIL);
    expect(owner).toBe('owner');
    // Same account again: found by its Google id.
    expect(await userForGoogle(db, { sub: 'sub-owner', email: 'owner@example.com', name: 'Owner' }, OWNER_EMAIL)).toBe('owner');
    // Another Google account that claims the same email can't take 'owner' over.
    const other = await userForGoogle(db, { sub: 'sub-impostor', email: 'impostor@example.com', name: null }, OWNER_EMAIL);
    expect(other).not.toBe('owner');
  });

  it('creates a new user for anyone else and finds them again', async () => {
    const first = await userForGoogle(db, { sub: 'sub-a', email: 'a@example.com', name: 'A' }, OWNER_EMAIL);
    expect(first).not.toBe('owner');
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    const again = await userForGoogle(db, { sub: 'sub-a', email: 'a-renamed@example.com', name: 'A2' }, OWNER_EMAIL);
    expect(again).toBe(first);
    const row = await db.prepare('SELECT email, name FROM users WHERE id = ?').bind(first).first();
    expect(row).toEqual({ email: 'a-renamed@example.com', name: 'A2' });
  });

  it('accepts OWNER_EMAIL typed with quotes, spaces or capitals', async () => {
    expect(await userForGoogle(db, { sub: 'sub-owner', email: 'owner@example.com', name: null }, '  "Owner@Example.com" ')).toBe('owner');
  });

  it("doesn't hand out the owner's deck when OWNER_EMAIL is not set", async () => {
    expect(await userForGoogle(db, { sub: 'sub-owner', email: 'owner@example.com', name: null }, undefined)).not.toBe('owner');
  });
});

describe('browser flow', () => {
  const env = () => ({
    DB: db,
    SESSION_SECRET: SECRET,
    GOOGLE_CLIENT_ID: CLIENT_ID,
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    OWNER_EMAIL,
    LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
  });
  const cookiesFrom = (res: Response) => res.headers.getSetCookie().map((c) => c.split(';')[0]!).filter((c) => !c.endsWith('='));

  it('start → Google → callback signs in and returns to the page that asked', async () => {
    const start = await handleAuth(new Request('https://lacuna.test/auth/google/start?return=%2Fauthorize%3Fx%3D1'), env());
    expect(start!.status).toBe(302);
    const google = new URL(start!.headers.get('Location')!);
    expect(google.origin + google.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(google.searchParams.get('client_id')).toBe(CLIENT_ID);
    expect(google.searchParams.get('redirect_uri')).toBe('https://lacuna.test/auth/google/callback');
    expect(google.searchParams.get('scope')).toBe('openid email profile');
    expect(google.searchParams.get('code_challenge_method')).toBe('S256');
    const flowCookie = cookiesFrom(start!).join('; ');

    let tokenRequest: URLSearchParams | undefined;
    const fakeGoogle = (async (_url: string, init: RequestInit) => {
      tokenRequest = new URLSearchParams(init.body as string);
      const claims = validClaims({ nonce: google.searchParams.get('nonce'), sub: 'sub-flow', email: 'flow@example.com' });
      return Response.json({ id_token: idToken(claims) });
    }) as typeof fetch;

    const callbackUrl = `https://lacuna.test/auth/google/callback?state=${google.searchParams.get('state')}&code=the-code`;
    const callback = await handleAuth(new Request(callbackUrl, { headers: { Cookie: flowCookie } }), env(), fakeGoogle);
    expect(callback!.status).toBe(302);
    expect(callback!.headers.get('Location')).toBe('/authorize?x=1');
    expect(tokenRequest?.get('code')).toBe('the-code');
    expect(tokenRequest?.get('client_secret')).toBe('test-client-secret');
    expect(tokenRequest?.get('code_verifier')).toBeTruthy();

    const session = cookiesFrom(callback!).find((c) => c.startsWith('__Host-lacuna_session='))!;
    const me = await handleApi(new Request('https://lacuna.test/api/me', { headers: { Cookie: session } }), env());
    expect(await me!.json()).toMatchObject({ email: 'flow@example.com' });
  });

  it('rejects a callback whose state does not match', async () => {
    const start = await handleAuth(new Request('https://lacuna.test/auth/google/start'), env());
    const flowCookie = cookiesFrom(start!).join('; ');
    const res = await handleAuth(
      new Request('https://lacuna.test/auth/google/callback?state=forged&code=x', { headers: { Cookie: flowCookie } }),
      env(),
      (async () => {
        throw new Error('Google must not be called');
      }) as typeof fetch,
    );
    expect(res!.status).toBe(400);
  });

  it('never returns to another site', async () => {
    for (const evil of ['https://evil.example', '//evil.example', '/\\evil.example']) {
      const start = await handleAuth(new Request(`https://lacuna.test/auth/google/start?return=${encodeURIComponent(evil)}`), env());
      const google = new URL(start!.headers.get('Location')!);
      const fakeGoogle = (async () =>
        Response.json({ id_token: idToken(validClaims({ nonce: google.searchParams.get('nonce') })) })) as typeof fetch;
      const callback = await handleAuth(
        new Request(`https://lacuna.test/auth/google/callback?state=${google.searchParams.get('state')}&code=c`, {
          headers: { Cookie: cookiesFrom(start!).join('; ') },
        }),
        env(),
        fakeGoogle,
      );
      expect(callback!.headers.get('Location'), evil).toBe('/');
    }
  });
});
