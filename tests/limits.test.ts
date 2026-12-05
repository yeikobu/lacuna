// Usage limits per user (task 5.3): new words per day and in all, and requests per minute. Over a limit the
// tool says what Claude should tell the learner, and nothing is saved; words already saved never count.
//
// Runs against a real local D1 (wrangler's getPlatformProxy, in memory) with the real migrations applied.

import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testDatabase } from './helpers';
import { asUserId, Deck, type UserId } from '../src/worker/deck';
import { DEFAULT_LIMITS, limitsFrom, type Limits } from '../src/worker/limits';
import { createServer } from '../src/worker/mcp';
import { getSettings } from '../src/worker/users';

const CARLA = asUserId('carla');
const DIEGO = asUserId('diego');

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await testDatabase());
  const now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO users (id, created_at) VALUES (?, ?)').bind(CARLA, now),
    db.prepare('INSERT INTO users (id, created_at) VALUES (?, ?)').bind(DIEGO, now),
  ]);
}, 60_000);

afterAll(async () => {
  await dispose?.();
});

async function connect(userId: UserId, options: { limits?: Limits; overRequestLimit?: boolean }) {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const { settings } = (await getSettings(db, userId))!;
  await createServer(new Deck(db, userId), settings, options).connect(serverSide);
  const client = new Client({ name: 'limits-test', version: '1' });
  await client.connect(clientSide);
  return async (name: string, args: Record<string, unknown> = {}) => {
    const result = (await client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
    return { isError: Boolean(result.isError), text: result.content[0]?.text ?? '' };
  };
}

const word = (term: string) => ({ term, meaning: `meaning of ${term}` });

describe('limitsFrom', () => {
  it('reads whole numbers above zero, and falls back to the defaults for anything else', () => {
    expect(limitsFrom({ LIMIT_WORDS_PER_DAY: '50', LIMIT_WORDS_TOTAL: ' 1000 ' })).toEqual({ wordsPerDay: 50, wordsTotal: 1000 });
    expect(limitsFrom({})).toEqual(DEFAULT_LIMITS);
    for (const bad of ['0', '-5', '1.5', 'many', '']) {
      expect(limitsFrom({ LIMIT_WORDS_PER_DAY: bad, LIMIT_WORDS_TOTAL: bad })).toEqual(DEFAULT_LIMITS);
    }
  });
});

describe('words per day', () => {
  it('stops saving new words at the limit, with a message for Claude to pass on', async () => {
    const call = await connect(CARLA, { limits: { wordsPerDay: 2, wordsTotal: 100 } });
    expect((await call('add_word', word('take a breather'))).isError).toBe(false);
    expect((await call('add_word', word('run out of'))).isError).toBe(false);

    const third = await call('add_word', word('deadline'));
    expect(third.isError).toBe(true);
    expect(third.text).toMatch(/^Not saved: the learner has saved 2 new words in the last 24 hours/);
    expect(third.text).toMatch(/in their language/);
    expect(third.text).toMatch(/Don't retry/);
    expect(await new Deck(db, CARLA).findByTerm('deadline')).toBeNull();
  });

  it('still answers for a word already saved, which adds nothing', async () => {
    const call = await connect(CARLA, { limits: { wordsPerDay: 2, wordsTotal: 100 } });
    const again = await call('add_word', word('Run out of'));
    expect(again.isError).toBe(false);
    expect(JSON.parse(again.text).already_saved).toBe(true);
  });

  it('counts only the last 24 hours', async () => {
    // Move Carla's words to two days ago: the day is free again.
    await db.prepare('UPDATE words SET created_at = created_at - ? WHERE user_id = ?').bind(2 * 86_400_000, CARLA).run();
    const call = await connect(CARLA, { limits: { wordsPerDay: 2, wordsTotal: 100 } });
    expect((await call('add_word', word('deadline'))).isError).toBe(false);
  });

  it("doesn't touch anyone else", async () => {
    const call = await connect(DIEGO, { limits: { wordsPerDay: 2, wordsTotal: 100 } });
    expect((await call('add_word', word('take a breather'))).isError).toBe(false);
  });
});

describe('words in all', () => {
  it('stops at the total, and says how to make room', async () => {
    const call = await connect(CARLA, { limits: { wordsPerDay: 100, wordsTotal: 3 } });
    const full = await call('add_word', word('give up'));
    expect(full.isError).toBe(true);
    expect(full.text).toMatch(/^Not saved: the learner has 3 words saved/);
    expect(full.text).toMatch(/delete some they already know/);
  });
});

describe('requests per minute', () => {
  it('turns every tool into a message to wait a minute, without running it', async () => {
    const call = await connect(DIEGO, { overRequestLimit: true });
    for (const [tool, args] of [
      ['get_practice_words', {}],
      ['add_word', word('look forward to')],
      ['get_stats', {}],
    ] as const) {
      const result = await call(tool, args);
      expect(result.isError, tool).toBe(true);
      expect(result.text, tool).toMatch(/^Not done: too many requests to Lacuna in the last minute/);
    }
    expect(await new Deck(db, DIEGO).findByTerm('look forward to')).toBeNull();
  });
});
