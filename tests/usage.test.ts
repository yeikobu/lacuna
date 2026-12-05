// The usage panel (task 5.4): counts across all users, by day in the viewer's time zone, for the
// administrator only, and never anyone's words, email or id.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testDatabase } from './helpers';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck, OWNER_ID, type UserId } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { usageReport } from '../src/worker/usage';
import type { UsageResponse } from '../src/shared/types';

const SECRET = 'usage-test-session-secret-0123456789';
const EVA = asUserId('eva');
const FRAN = asUserId('fran');
const DAY = 86_400_000;

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
  const now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(EVA, 'eva@example.com', now),
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(FRAN, 'fran@example.com', now - 3 * DAY),
  ]);
  const eva = new Deck(db, EVA);
  const fran = new Deck(db, FRAN);
  const w = (await eva.add({ term: 'secret word of eva', meaning: 'm' })).row;
  await eva.add({ term: 'another of eva', meaning: 'm' });
  await eva.review(w.id, 3, 'production', undefined);
  await fran.add({ term: 'fran only', meaning: 'm' });
  // Fran saved it three days ago.
  await db.prepare('UPDATE words SET created_at = created_at - ? WHERE user_id = ?').bind(3 * DAY, FRAN).run();
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

const env = () => ({ DB: db, SESSION_SECRET: SECRET, LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit });
async function get(path: string, userId: UserId) {
  const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, userId)).split(';')[0]!;
  return (await handleApi(new Request(`https://lacuna.test${path}`, { headers: { Cookie: cookie } }), env()))!;
}

describe('the usage panel', () => {
  it('is for the administrator only, and /api/me says who that is', async () => {
    expect((await get('/api/admin/usage', EVA)).status).toBe(403);
    expect((await (await get('/api/me', EVA)).json<{ admin: boolean }>()).admin).toBe(false);
    expect((await get('/api/admin/usage', OWNER_ID)).status).toBe(200);
    expect((await (await get('/api/me', OWNER_ID)).json<{ admin: boolean }>()).admin).toBe(true);
  });

  it('counts users, words, reviews and active users, day by day', async () => {
    const report = await (await get('/api/admin/usage?offset=0', OWNER_ID)).json<UsageResponse>();
    expect(report.totals).toEqual({ users: 3, words: 3, reviews: 1, activeLast7Days: 2 }); // owner + Eva + Fran
    expect(report.days).toHaveLength(30);
    const today = report.days.at(-1)!;
    expect(today).toMatchObject({ newUsers: 2, active: 1, words: 2, reviews: 1 }); // owner and Eva joined today
    const threeDaysAgo = report.days.at(-4)!;
    expect(threeDaysAgo).toMatchObject({ newUsers: 1, active: 1, words: 1, reviews: 0 });
  });

  it('never includes anyone\'s words, email or id', async () => {
    const text = JSON.stringify(await (await get('/api/admin/usage', OWNER_ID)).json());
    expect(text).not.toMatch(/eva|fran|secret|example\.com|owner/);
  });

  it("buckets days in the viewer's time zone", async () => {
    const now = Date.UTC(2026, 11, 5, 1, 0); // 1:00 UTC is still the 4th in Santiago (UTC-3)
    const report = await usageReport(db, -180, now);
    expect(report.days.at(-1)!.date).toBe('2026-12-04');
    expect((await usageReport(db, 0, now)).days.at(-1)!.date).toBe('2026-12-05');
  });
});
