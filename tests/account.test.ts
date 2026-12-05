// Your data and your account (task 5.1): the download holds everything about one user and nothing about
// anyone else; deleting removes the user's words, reviews and Claude connections, and leaves others alone.
//
// Runs against a real local D1 (wrangler's getPlatformProxy, in memory) with the real migrations applied.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testDatabase } from './helpers';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck, type UserId } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { getSettings } from '../src/worker/users';

const SECRET = 'account-test-session-secret-0123456789';
const ANA = asUserId('ana');
const BRUNO = asUserId('bruno');

let db: D1Database;
let dispose: () => Promise<void>;

/** Claude connections, as the OAuth provider keeps them: grants per user, revoked one by one. */
const grants = new Map<string, { id: string; clientId: string; userId: string; scope: string[]; metadata: object; createdAt: number }[]>();
const oauth = {
  listUserGrants: async (userId: string) => ({ items: grants.get(userId) ?? [] }),
  revokeGrant: async (grantId: string, userId: string) => {
    grants.set(userId, (grants.get(userId) ?? []).filter((g) => g.id !== grantId));
  },
};

const env = () => ({
  DB: db,
  SESSION_SECRET: SECRET,
  LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
  OAUTH_PROVIDER: oauth,
});

async function cookieFor(userId: UserId) {
  return (await sessionCookie(new Request('https://lacuna.test/'), SECRET, userId)).split(';')[0]!;
}

async function call(path: string, userId: UserId, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Cookie', await cookieFor(userId));
  return (await handleApi(new Request(`https://lacuna.test${path}`, { ...init, headers }), env()))!;
}

const remove = (userId: UserId, body: unknown, origin?: string) =>
  call('/api/account', userId, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
    body: JSON.stringify(body),
  });

const count = async (table: 'words' | 'reviews', userId: UserId) =>
  (await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`).bind(userId).first<{ n: number }>())!.n;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
  const now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO users (id, email, name, google_sub, created_at) VALUES (?, ?, ?, ?, ?)').bind(ANA, 'ana@example.com', 'Ana', 'g-ana', now),
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(BRUNO, 'bruno@example.com', now),
  ]);
  const ana = new Deck(db, ANA);
  const bruno = new Deck(db, BRUNO);
  const word = (await ana.add({ term: 'take a breather', meaning: 'rest for a short time', translation: 'descansar un poco' })).row;
  await ana.add({ term: 'run out of', meaning: 'use all of something' });
  await ana.review(word.id, 3, 'production', 'said it naturally');
  const brunoWord = (await bruno.add({ term: 'deadline', meaning: 'the latest time to finish something' })).row;
  await bruno.review(brunoWord.id, 1, 'recognition', undefined);
  grants.set(ANA, [{ id: 'g1', clientId: 'claude', userId: ANA, scope: [], metadata: {}, createdAt: 1_765_000_000 }]);
  grants.set(BRUNO, [{ id: 'g2', clientId: 'claude', userId: BRUNO, scope: [], metadata: {}, createdAt: 1_765_000_000 }]);
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

describe('the data download', () => {
  it("holds the user's account, settings, words, reviews and connections, and nobody else's", async () => {
    const res = await call('/api/account.json', ANA, { headers: { 'Accept-Language': 'es-ES' } });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Disposition')).toMatch(/^attachment; filename="lacuna-datos-\d{4}-\d{2}-\d{2}\.json"$/);
    const data = await res.json<{
      account: { id: string; email: string; googleAccountId: string; createdAt: string };
      settings: { newWordsPerDay: number };
      words: { term: string; translation: string | null; scheduling: unknown; state: string }[];
      reviews: { term: string; rating: number; note: string; log: unknown }[];
      connections: { client: string; connectedAt: string }[];
    }>();
    expect(data.account).toMatchObject({ id: 'ana', email: 'ana@example.com', googleAccountId: 'g-ana' });
    expect(data.account.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(data.settings.newWordsPerDay).toBe(5);
    expect(data.words.map((w) => w.term)).toEqual(['take a breather', 'run out of']);
    expect(data.words[0]).toMatchObject({ translation: 'descansar un poco', state: 'review' });
    expect(typeof data.words[0]!.scheduling).toBe('object');
    expect(data.reviews).toHaveLength(1);
    expect(data.reviews[0]).toMatchObject({ term: 'take a breather', rating: 3, note: 'said it naturally' });
    expect(typeof data.reviews[0]!.log).toBe('object');
    expect(data.connections).toEqual([{ client: 'claude', scope: [], connectedAt: '2025-12-06T05:46:40.000Z' }]);
    expect(JSON.stringify(data)).not.toMatch(/bruno|deadline/);
  });

  it('is named in English for an English interface', async () => {
    const res = await call('/api/account.json', ANA, { headers: { 'Accept-Language': 'en-GB' } });
    expect(res.headers.get('Content-Disposition')).toMatch(/lacuna-data-/);
  });
});

describe('deleting the account', () => {
  it('needs the confirmation in the body, and only from this site', async () => {
    expect((await remove(ANA, {})).status).toBe(400);
    expect((await remove(ANA, { confirm: true })).status).toBe(400);
    expect((await remove(ANA, { confirm: 'delete my account' }, 'https://evil.example')).status).toBe(403);
    expect(await count('words', ANA)).toBe(2);
  });

  it("removes the user, their words, reviews and Claude connections, and signs them out", async () => {
    const res = await remove(ANA, { confirm: 'delete my account' });
    expect(res.status).toBe(204);
    expect(res.headers.get('Set-Cookie')).toMatch(/lacuna_session=; Max-Age=0/);
    expect(await count('words', ANA)).toBe(0);
    expect(await count('reviews', ANA)).toBe(0);
    expect(await getSettings(db, ANA)).toBeNull(); // what the MCP endpoint checks: Claude's tokens are refused
    expect(grants.get(ANA)).toEqual([]);
    // The old session cookie no longer finds a user.
    expect((await call('/api/me', ANA)).status).toBe(401);
    expect((await call('/api/account.json', ANA)).status).toBe(401);
  });

  it('leaves everyone else as they were', async () => {
    expect(await count('words', BRUNO)).toBe(1);
    expect(await count('reviews', BRUNO)).toBe(1);
    expect(await getSettings(db, BRUNO)).not.toBeNull();
    expect(grants.get(BRUNO)).toHaveLength(1);
  });
});

describe('the owner password after the owner account was deleted', () => {
  it('starts the owner account again, empty, instead of signing in to nobody', async () => {
    const { ensureOwner } = await import('../src/worker/users');
    await db.prepare("DELETE FROM users WHERE id = 'owner'").run();
    expect(await getSettings(db, asUserId('owner'))).toBeNull();
    expect(await ensureOwner(db)).toBe('owner');
    expect(await getSettings(db, asUserId('owner'))).not.toBeNull();
    expect(await ensureOwner(db)).toBe('owner'); // and does nothing when it exists
  });
});
