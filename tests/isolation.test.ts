// Isolation between users (task 3.3): Alice and Bob each have a deck in the same database, and nothing
// either does through the MCP tools or the dashboard API can read or change the other's words.
//
// Runs against a real local D1 (wrangler's getPlatformProxy, in memory) with the real migrations applied.

import { readdirSync, readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { getPlatformProxy } from 'wrangler';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck, type UserId } from '../src/worker/deck';
import { createServer } from '../src/worker/mcp';
import { sessionCookie } from '../src/worker/session';

const SECRET = 'isolation-test-session-secret-0123456789';
const ALICE = asUserId('alice');
const BOB = asUserId('bob');

let proxy: Awaited<ReturnType<typeof getPlatformProxy>>;
let db: D1Database;
let alice: Deck;
let bob: Deck;
let bobWordId: number;
let aliceWordId: number;

/** Applies migrations/*.sql in order, statement by statement. */
async function migrate(database: D1Database) {
  for (const file of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/--.*$/gm, '');
    for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
      await database.prepare(statement).run();
    }
  }
}

beforeAll(async () => {
  proxy = await getPlatformProxy({ configPath: 'wrangler.jsonc', persist: false });
  db = (proxy.env as { DB: D1Database }).DB;
  await migrate(db);
  const now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(ALICE, 'alice@example.com', now),
    db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').bind(BOB, 'bob@example.com', now),
  ]);
  alice = new Deck(db, ALICE);
  bob = new Deck(db, BOB);

  // Both save the same expression: allowed, they are different decks.
  aliceWordId = (await alice.add({ term: 'run out of', meaning: 'use all of something', translation: 'quedarse sin' })).row.id;
  const bobAdd = await bob.add({ term: 'Run  OUT of', meaning: "Bob's copy", context: 'Bob only' });
  expect(bobAdd.created).toBe(true);
  bobWordId = bobAdd.row.id;
  await bob.add({ term: 'figure out', meaning: 'understand' });
  // Bob forgets his word once, so it shows in his "hardest" lists and nowhere else.
  await bob.review(bobWordId, 1, 'production', 'Bob forgot');
}, 60_000);

afterAll(async () => {
  await proxy?.dispose();
});

describe('Deck', () => {
  it('keeps the same term apart per user', async () => {
    expect(aliceWordId).not.toBe(bobWordId);
    expect((await alice.findByTerm('run out of'))?.meaning).toBe('use all of something');
    expect((await bob.findByTerm('run out of'))?.meaning).toBe("Bob's copy");
  });

  it("can't read, review, edit or delete another user's word", async () => {
    expect(await alice.get(bobWordId)).toBeNull();
    expect(await alice.review(bobWordId, 4, 'production', 'not mine')).toBeNull();
    expect(await alice.update(bobWordId, { meaning: 'hijacked', suspended: true })).toBeNull();
    expect(await alice.delete(bobWordId)).toBe(false);

    const untouched = await bob.get(bobWordId);
    expect(untouched?.meaning).toBe("Bob's copy");
    expect(untouched?.suspended).toBe(0);
    const bobReviews = await db.prepare('SELECT COUNT(*) AS n FROM reviews WHERE word_id = ?').bind(bobWordId).first<{ n: number }>();
    expect(bobReviews?.n).toBe(1); // only Bob's own review
  });

  it('lists, searches and counts only its own words', async () => {
    const aliceSearch = await alice.search(undefined, 50);
    expect(aliceSearch.map((w) => w.id)).toEqual([aliceWordId]);
    expect(await alice.search('Bob', 50)).toEqual([]);
    expect(await alice.search('figure', 50)).toEqual([]);

    const queue = await alice.practiceQueue(30, 10);
    expect([...queue.reviews, ...queue.new_words].map((w) => w.id)).toEqual([aliceWordId]);

    const stats = await alice.stats();
    expect(stats.words.total).toBe(1);
    expect(stats.reviews.last_24h).toBe(0);
    expect(stats.hardest_words).toEqual([]);

    const bobStats = await bob.stats();
    expect(bobStats.words.total).toBe(2);
    expect(bobStats.hardest_words).toHaveLength(1);
  });
});

describe('MCP tools', () => {
  async function connect(userId: UserId) {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createServer(new Deck(db, userId)).connect(serverSide);
    const client = new Client({ name: 'isolation-test', version: '1' });
    await client.connect(clientSide);
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = (await client.callTool({ name, arguments: args })) as {
        content: { type: string; text: string }[];
        isError?: boolean;
      };
      const text = result.content[0]?.text ?? '';
      return { isError: Boolean(result.isError), text, json: () => JSON.parse(text) };
    };
    return { client, call };
  }

  it("every tool only sees the caller's deck", async () => {
    const { client, call } = await connect(ALICE);

    const queue = (await call('get_practice_words', { limit: 30, new_words: 10 })).json();
    expect([...queue.reviews, ...queue.new_words].map((w: { id: number }) => w.id)).toEqual([aliceWordId]);

    const search = (await call('search_words', { limit: 50 })).json();
    expect(search.map((w: { id: number }) => w.id)).toEqual([aliceWordId]);

    expect((await call('get_stats')).json().words.total).toBe(1);

    for (const [tool, args] of [
      ['review_word', { id: bobWordId, rating: 4 }],
      ['update_word', { id: bobWordId, meaning: 'hijacked' }],
      ['delete_word', { id: bobWordId }],
    ] as const) {
      const result = await call(tool, args);
      expect(result.isError, tool).toBe(true);
      expect(result.text, tool).toMatch(/No word with id/);
    }

    // add_word of Bob's term creates Alice's own entry instead of returning Bob's.
    const added = (await call('add_word', { term: 'figure out', meaning: 'Alice version' })).json();
    expect(added.already_saved).toBe(false);
    expect(added.word.meaning).toBe('Alice version');
    await call('delete_word', { id: added.word.id });

    expect((await bob.get(bobWordId))?.meaning).toBe("Bob's copy");
    await client.close();
  });
});

describe('Dashboard API', () => {
  const env = () => ({
    DB: db,
    SESSION_SECRET: SECRET,
    LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit,
  });

  async function cookieFor(userId: UserId) {
    const header = await sessionCookie(new Request('https://lacuna.test/'), SECRET, userId);
    return header.split(';')[0]!;
  }

  async function get(path: string, cookie: string) {
    const res = await handleApi(new Request(`https://lacuna.test${path}`, { headers: { Cookie: cookie } }), env());
    return res!;
  }

  it("returns only the signed-in user's stats and words", async () => {
    const cookie = await cookieFor(ALICE);
    const stats = await (await get('/api/stats', cookie)).json<{ counts: { total: number }; hardest: unknown[] }>();
    expect(stats.counts.total).toBe(1);
    expect(stats.hardest).toEqual([]);

    const words = await (await get('/api/words?q=&status=', cookie)).json<{ words: { id: number }[] }>();
    expect(words.words.map((w) => w.id)).toEqual([aliceWordId]);

    const search = await (await get('/api/words?q=Bob&status=', cookie)).json<{ words: unknown[] }>();
    expect(search.words).toEqual([]);
  });

  it('rejects a session cookie whose user was changed', async () => {
    const [name, value] = (await cookieFor(ALICE)).split('=') as [string, string];
    const forged = `${name}=${value.replace(/^alice\./, 'bob.')}`;
    expect((await get('/api/stats', forged)).status).toBe(401);
    expect((await get('/api/stats', '')).status).toBe(401);
  });
});
