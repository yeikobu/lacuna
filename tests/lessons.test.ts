// Lecciones: how a lesson goes from not started to passed, through the dashboard and through the assistant,
// for one user without touching another's, and out with the account.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testDatabase } from './helpers';
import { accountExport, deleteAccount } from '../src/worker/account';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck, type UserId } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { LESSONS } from '../src/client/lessons';
import { withVariation } from '../src/client/lessons/script';
import { LESSON_LEVELS, nextLesson, READY, READY_LESSONS, ROADMAP, type LessonProgress } from '../src/shared/lessons';

const SECRET = 'lessons-test-session-secret-0123456789';
const ANA = asUserId('ana');
const BRUNO = asUserId('bruno');

let db: D1Database;
let dispose: () => Promise<void>;

async function call(method: string, path: string, userId: UserId, body?: unknown, origin?: string) {
  const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, userId)).split(';')[0]!;
  const request = new Request(`https://lacuna.test${path}`, {
    method,
    headers: { Cookie: cookie, 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const limiter = { limit: async () => ({ success: true }) } as RateLimit;
  return (await handleApi(request, { DB: db, SESSION_SECRET: SECRET, LOGIN_LIMITER: limiter }))!;
}
const lessons = async (userId: UserId) => (await (await call('GET', '/api/lessons', userId)).json<{ lessons: LessonProgress[] }>()).lessons;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
  for (const id of [ANA, BRUNO]) await db.prepare('INSERT INTO users (id, created_at) VALUES (?, ?)').bind(id, Date.now()).run();
}, 60_000);
afterAll(async () => {
  await dispose?.();
});

describe('the roadmap', () => {
  it('has no repeated lesson, and every lesson that can be opened is on it', () => {
    const ids = LESSON_LEVELS.flatMap((level) => [...ROADMAP[level]] as string[]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of READY_LESSONS) expect(ids).toContain(id);
  });
});

describe('the lesson to go on with', () => {
  const at = (lesson: LessonProgress['lesson'], status: LessonProgress['status']): LessonProgress => ({ lesson, status, goalsMet: null, attempts: 0 });
  it('starts at the level of the settings', () => {
    expect(nextLesson([], 'beginner')).toBe('introduce');
    expect(nextLesson([], 'intermediate')).toBe('hotel');
    expect(nextLesson([], null)).toBe('introduce');
    // Nothing written yet for that level: the roadmap from its start.
    expect(nextLesson([], 'advanced')).toBe('introduce');
  });
  it('goes back to what was left halfway, the latest first', () => {
    expect(nextLesson([at('introduce', 'retry'), at('cafe', 'studying'), at('repair', 'passed')], 'beginner')).toBe('cafe');
  });
  it('follows the last one started, then fills the gaps, then ends', () => {
    expect(nextLesson([at('introduce', 'passed'), at('cafe', 'passed')], 'beginner')).toBe('groceries');
    expect(nextLesson([at('now', 'passed')], 'beginner')).toBe('weekend');
    expect(nextLesson([at('hotel', 'passed')], 'intermediate')).toBe('introduce');
    expect(nextLesson([at('cafe', 'passed')], 'beginner', 'cafe')).toBe('groceries');
    expect(nextLesson(READY_LESSONS.map((id) => at(id, 'passed')), 'beginner')).toBeNull();
  });
});

describe('every lesson that can be opened', () => {
  it.each(READY_LESSONS)('%s: its goals match, and its script says which lesson to record', (id) => {
    const lesson = LESSONS[id];
    expect(lesson.mission.goals).toHaveLength(READY[id].goals);
    expect(lesson.script).toContain(`lesson "${id}"`);
    for (const [term] of lesson.expressions) expect(lesson.script).toContain(term.split(/…|\(/)[0]!.trim());
    // Claude's link takes about 14,000 characters of prompt; a variation goes in before the help and the goals.
    for (const change of lesson.variations) {
      const script = withVariation(lesson.script, change);
      expect(script).toContain(change);
      expect(script.indexOf(change)).toBeLessThan(script.indexOf('HELPING ME'));
      expect(script.length).toBeLessThan(8000);
    }
    expect(lesson.variations).toHaveLength(3);
  });
});

describe('progress', () => {
  it('goes from nothing to studying, to retry and to passed, and stays passed', async () => {
    expect(await lessons(ANA)).toEqual([]);
    expect((await call('POST', '/api/lessons/hotel/start', ANA)).status).toBe(200);
    expect(await lessons(ANA)).toEqual([{ lesson: 'hotel', status: 'studying', goalsMet: null, attempts: 0 }]);

    const deck = new Deck(db, ANA);
    expect(await deck.lessons.record('hotel', 3)).toMatchObject({ status: 'retry', goalsMet: 3, attempts: 1 });
    expect(await deck.lessons.record('hotel', 1)).toMatchObject({ status: 'retry', goalsMet: 3, attempts: 2 });
    expect(await deck.lessons.record('hotel', READY.hotel.goals)).toMatchObject({ status: 'passed', goalsMet: 4, attempts: 3 });
    expect(await deck.lessons.record('hotel', 0)).toMatchObject({ status: 'passed', goalsMet: 4, attempts: 4 });
    await call('POST', '/api/lessons/hotel/start', ANA);
    expect((await lessons(ANA))[0]!.status).toBe('passed');
  });

  it('dates each practice the assistant records, for the streak: not setting off, nor marking it by hand', async () => {
    const { lessons: practised } = await new Deck(db, ANA).dashboardStats();
    expect(practised).toHaveLength(4);
    expect(Date.now() - practised.at(-1)!).toBeLessThan(60_000);
    await call('PUT', '/api/lessons/hotel', BRUNO, { passed: true });
    expect((await new Deck(db, BRUNO).dashboardStats()).lessons).toEqual([]);
    await db.prepare('DELETE FROM lesson_progress WHERE user_id = ?').bind(BRUNO).run();
  });

  it("belongs to one user: another's is untouched", async () => {
    expect(await lessons(BRUNO)).toEqual([]);
  });

  it('can be marked by hand, both ways', async () => {
    await call('PUT', '/api/lessons/hotel', BRUNO, { passed: true });
    expect((await lessons(BRUNO))[0]).toMatchObject({ status: 'passed', attempts: 0 });
    await call('PUT', '/api/lessons/hotel', BRUNO, { passed: false });
    expect((await lessons(BRUNO))[0]!.status).toBe('studying');
  });

  it('refuses unknown lessons, bad bodies and other sites', async () => {
    expect((await call('POST', '/api/lessons/debate/start', ANA)).status).toBe(404);
    expect((await call('POST', '/api/lessons/hotel', ANA, { passed: true })).status).toBe(404);
    expect((await call('PUT', '/api/lessons/hotel', ANA, { passed: 'yes' })).status).toBe(400);
    expect((await call('PUT', '/api/lessons/hotel', ANA, { passed: false }, 'https://evil.example')).status).toBe(403);
    expect((await call('POST', '/api/lessons/hotel/start', asUserId('nobody'))).status).toBe(401);
  });

  it('is in the data download and goes with the account', async () => {
    const data = await accountExport(db, ANA, undefined);
    expect(data!.lessons).toHaveLength(1);
    expect(data!.lessons[0]).toMatchObject({ lesson: 'hotel', status: 'passed', goalsMet: 4 });
    expect(data!.lessons[0]!.practices.map((p) => p.goalsMet)).toEqual([3, 1, 4, 0]);
    await deleteAccount(db, ANA, undefined);
    const left = await db.prepare('SELECT user_id FROM lesson_progress').all<{ user_id: string }>();
    expect(left.results).toEqual([{ user_id: 'bruno' }]);
    expect((await db.prepare('SELECT COUNT(*) AS n FROM lesson_practices').first<{ n: number }>())!.n).toBe(0);
  });
});
