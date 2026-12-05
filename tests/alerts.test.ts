// Alerts by email when server errors go up (task 5.4): errors are counted per minute; the scheduled check
// emails past the threshold in 10 minutes, at most once an hour, and keeps 7 days of counts.

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabase } from './helpers';
import { checkErrors, recordError } from '../src/worker/alerts';

const MINUTE = 60_000;
const NOW = Date.UTC(2026, 11, 5, 12, 0);

let db: D1Database;
let dispose: () => Promise<void>;

/** Just what checkErrors uses of KV. */
function memoryKv() {
  const store = new Map<string, string>();
  return {
    get: async (key: string) => store.get(key) ?? null,
    put: async (key: string, value: string) => void store.set(key, value),
  } as unknown as KVNamespace;
}

let sent: { subject: string; text: string }[];
let kv: KVNamespace;
const check = (now: number, threshold = 10) =>
  checkErrors({ db, kv, threshold, site: 'lacuna.test', now, send: async (subject, text) => void sent.push({ subject, text }) });

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

beforeEach(async () => {
  await db.prepare('DELETE FROM error_counts').run();
  sent = [];
  kv = memoryKv();
});

async function errors(count: number, at: number) {
  for (let i = 0; i < count; i++) await recordError(db, at);
}

describe('alerts', () => {
  it('counts errors per minute', async () => {
    await errors(3, NOW);
    await errors(2, NOW + 30_000); // same minute
    await errors(1, NOW + MINUTE);
    const { results } = await db.prepare('SELECT minute, errors FROM error_counts ORDER BY minute').all();
    expect(results).toEqual([
      { minute: NOW / MINUTE, errors: 5 },
      { minute: NOW / MINUTE + 1, errors: 1 },
    ]);
  });

  it('stays quiet below the threshold', async () => {
    await errors(9, NOW - 2 * MINUTE);
    expect(await check(NOW)).toEqual({ errors: 9, sent: false });
    expect(sent).toEqual([]);
  });

  it('emails at the threshold, saying how many, where, and where to look', async () => {
    await errors(6, NOW - 3 * MINUTE);
    await errors(4, NOW - 9 * MINUTE);
    await errors(50, NOW - 11 * MINUTE); // outside the 10 minutes
    expect(await check(NOW)).toEqual({ errors: 10, sent: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toBe('Lacuna: 10 server errors in 10 minutes on lacuna.test');
    expect(sent[0]!.text).toMatch(/Observability/);
  });

  it('emails at most once an hour', async () => {
    await errors(20, NOW);
    await check(NOW);
    await errors(20, NOW + 30 * MINUTE);
    expect((await check(NOW + 30 * MINUTE)).sent).toBe(false);
    await errors(20, NOW + 61 * MINUTE);
    expect((await check(NOW + 61 * MINUTE)).sent).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it('keeps 7 days of counts', async () => {
    await errors(1, NOW - 8 * 24 * 60 * MINUTE);
    await errors(1, NOW - 6 * 24 * 60 * MINUTE);
    await check(NOW);
    const { results } = await db.prepare('SELECT COUNT(*) AS n FROM error_counts').all<{ n: number }>();
    expect(results[0]!.n).toBe(1);
  });
});
