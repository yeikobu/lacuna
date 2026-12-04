// Connecting Claude (task 4.4): /api/me says whether Claude is connected, and the Project instructions the
// guide offers to copy carry the user's language and level.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { projectInstructions } from '../src/client/lib/projectInstructions';
import { claudeConnection, handleApi } from '../src/worker/api';
import { asUserId } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { testDatabase } from './helpers';

const SECRET = 'connect-test-session-secret-0123456789';
const CARMEN = asUserId('carmen');

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
  await db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(CARMEN, 'carmen@example.com', Date.now()).run();
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

type Grants = Parameters<typeof claudeConnection>[0];
const grants = (createdAt: number[]): Grants => ({
  listUserGrants: async (userId: string) => ({
    items: createdAt.map((t, i) => ({ id: `g${i}`, clientId: 'claude', userId, scope: [], metadata: {}, createdAt: t })),
  }),
});

describe('claudeConnection', () => {
  it('is connected since the oldest grant, in milliseconds', async () => {
    expect(await claudeConnection(grants([1_765_000_000, 1_764_000_000]), CARMEN)).toEqual({
      connected: true,
      since: 1_764_000_000_000,
    });
  });

  it('is not connected without grants, without the provider, or when listing fails', async () => {
    const none = { connected: false, since: null };
    expect(await claudeConnection(grants([]), CARMEN)).toEqual(none);
    expect(await claudeConnection(undefined, CARMEN)).toEqual(none);
    const broken = { listUserGrants: async () => { throw new Error('KV down'); } } as unknown as Grants;
    expect(await claudeConnection(broken, CARMEN)).toEqual(none);
  });

  it('asks only for the signed-in user', async () => {
    const asked: string[] = [];
    const spy = { listUserGrants: async (userId: string) => { asked.push(userId); return { items: [] }; } } as unknown as Grants;
    const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, CARMEN)).split(';')[0]!;
    const res = await handleApi(new Request('https://lacuna.test/api/me', { headers: { Cookie: cookie } }), {
      DB: db,
      SESSION_SECRET: SECRET,
      LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
      OAUTH_PROVIDER: spy,
    });
    expect(await res!.json()).toMatchObject({ claude: { connected: false, since: null } });
    expect(asked).toEqual(['carmen']);
  });
});

describe('projectInstructions', () => {
  it('carries the native language and the level', () => {
    const text = projectInstructions({ nativeLanguage: 'pt', targetLanguage: 'en', level: 'beginner', newPerDay: 5 });
    expect(text).toContain("I'm a native Portuguese speaker.");
    expect(text).toContain('beginner (A1–A2)');
    expect(text).toContain('get_practice_words');
    expect(text).not.toMatch(/undefined|null|\n\n\n/);
  });

  it('still reads well before the settings are saved', () => {
    const text = projectInstructions({ nativeLanguage: null, targetLanguage: 'en', level: null, newPerDay: 5 });
    expect(text.startsWith('You are my English speaking partner.')).toBe(true);
    expect(text).not.toMatch(/undefined|null|native  |\n\n\n/);
  });
});
