// Per-user settings (task 4.1): validation, defaults, the dashboard API, and the daily limit on new words.

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { getSettings, parseSettings } from '../src/worker/users';
import { testDatabase } from './helpers';

const SECRET = 'settings-test-session-secret-0123456789';
const ANA = asUserId('ana');
const BEN = asUserId('ben');
const DAY = 86_400_000;

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

beforeEach(async () => {
  await db.batch([
    db.prepare("DELETE FROM users WHERE id IN ('ana', 'ben')"),
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(ANA, 'ana@example.com', Date.now()),
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(BEN, 'ben@example.com', Date.now()),
  ]);
});

const env = () => ({ DB: db, SESSION_SECRET: SECRET, LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit });

async function api(userId: string, method: string, path: string, body?: unknown) {
  const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, asUserId(userId))).split(';')[0]!;
  const res = await handleApi(
    new Request(`https://lacuna.test${path}`, {
      method,
      headers: { Cookie: cookie, 'Content-Type': 'application/json', Origin: 'https://lacuna.test' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env(),
  );
  return res!;
}

describe('parseSettings', () => {
  it('accepts a complete, valid payload', () => {
    expect(parseSettings({ nativeLanguage: 'pt', level: 'beginner', newPerDay: 10 })).toEqual({
      nativeLanguage: 'pt',
      level: 'beginner',
      newPerDay: 10,
    });
  });

  it.each([
    ['an unknown language', { nativeLanguage: 'xx', level: 'beginner', newPerDay: 5 }],
    ['an unknown level', { nativeLanguage: 'es', level: 'expert', newPerDay: 5 }],
    ['too many new words', { nativeLanguage: 'es', level: 'beginner', newPerDay: 21 }],
    ['a negative number', { nativeLanguage: 'es', level: 'beginner', newPerDay: -1 }],
    ['a fraction', { nativeLanguage: 'es', level: 'beginner', newPerDay: 2.5 }],
    ['a missing field', { nativeLanguage: 'es', level: 'beginner' }],
    ['nothing at all', null],
  ])('rejects %s', (_, body) => {
    expect(typeof parseSettings(body)).toBe('string');
  });
});

describe('settings API', () => {
  it('starts unset and asks for setup', async () => {
    const me = await (await api(ANA, 'GET', '/api/me')).json<{ needsSetup: boolean; settings: unknown }>();
    expect(me.needsSetup).toBe(true);
    expect(me.settings).toEqual({ nativeLanguage: null, targetLanguage: 'en', level: null, newPerDay: 5 });
  });

  it('saves settings for the signed-in user only', async () => {
    const res = await api(ANA, 'PUT', '/api/settings', { nativeLanguage: 'fr', level: 'advanced', newPerDay: 12 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ nativeLanguage: 'fr', targetLanguage: 'en', level: 'advanced', newPerDay: 12 });

    const me = await (await api(ANA, 'GET', '/api/me')).json<{ needsSetup: boolean }>();
    expect(me.needsSetup).toBe(false);
    const ben = await getSettings(db, BEN);
    expect(ben).toEqual({ settings: { nativeLanguage: null, targetLanguage: 'en', level: null, newPerDay: 5 }, saved: false });
  });

  it('refuses invalid settings and other sites', async () => {
    expect((await api(ANA, 'PUT', '/api/settings', { nativeLanguage: 'es', level: 'god', newPerDay: 5 })).status).toBe(400);
    // Signed in, but the request comes from another site: refused.
    const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, ANA)).split(';')[0]!;
    const crossSite = await handleApi(
      new Request('https://lacuna.test/api/settings', {
        method: 'PUT',
        headers: { Cookie: cookie, Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: JSON.stringify({ nativeLanguage: 'es', level: 'beginner', newPerDay: 5 }),
      }),
      env(),
    );
    expect(crossSite!.status).toBe(403);
    expect((await getSettings(db, ANA))!.saved).toBe(false);
  });
});

describe('daily limit on new words', () => {
  it('introduces at most the daily number of new words in 24 hours', async () => {
    await db.prepare('UPDATE users SET new_per_day = 2 WHERE id = ?').bind(ANA).run();
    const deck = new Deck(db, ANA);
    const ids: number[] = [];
    for (const term of ['one', 'two', 'three', 'four', 'five']) ids.push((await deck.add({ term, meaning: term })).row.id);

    let queue = await deck.practiceQueue(30, 10);
    expect(queue.new_words_left_today).toBe(2);
    expect(queue.new_words.map((w) => w.term)).toEqual(['one', 'two']);

    // Practising two new words uses up the day.
    await deck.review(ids[0]!, 3, 'production', undefined);
    await deck.review(ids[1]!, 1, 'production', undefined);
    queue = await deck.practiceQueue(30, 10);
    expect(queue.new_words_left_today).toBe(0);
    expect(queue.new_words).toEqual([]);
    // Reviewing a word that is already in practice doesn't count again.
    await deck.review(ids[1]!, 3, 'production', undefined);
    expect(await deck.newWordsLeft()).toBe(0);

    // A day later the first reviews no longer count.
    expect(await deck.newWordsLeft(Date.now() + DAY + 1000)).toBe(2);

    // Saving words is never limited.
    expect((await deck.add({ term: 'six', meaning: 'six' })).created).toBe(true);
  });

  it("doesn't count another user's new words", async () => {
    await db.prepare('UPDATE users SET new_per_day = 1 WHERE id IN (?, ?)').bind(ANA, BEN).run();
    const ben = new Deck(db, BEN);
    const word = (await ben.add({ term: 'bens word', meaning: 'x' })).row.id;
    await ben.review(word, 3, 'production', undefined);
    expect(await ben.newWordsLeft()).toBe(0);
    expect(await new Deck(db, ANA).newWordsLeft()).toBe(1);
  });
});
