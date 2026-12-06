// Connecting Claude (task 4.4): /api/me says whether Claude is connected, and the Project instructions the
// guide offers to copy carry the user's language and level.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { projectInstructions } from '../src/client/lib/projectInstructions';
import { connectedAssistants, handleApi } from '../src/worker/api';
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

type Grants = Parameters<typeof connectedAssistants>[0];
type Grant = { clientId: string; createdAt: number };
/** Clients as the OAuth provider keeps them: metadata URLs, or registered clients with a name. */
const REGISTERED: Record<string, string> = { reg1: 'E2E Claude', reg2: 'Le Chat', reg3: '' };
const grants = (list: Grant[]): Grants => ({
  listUserGrants: async (userId: string) => ({
    items: list.map((g, i) => ({ id: `g${i}`, userId, scope: [], metadata: {}, ...g })),
  }),
  lookupClient: async (clientId: string) =>
    clientId in REGISTERED ? ({ clientId, clientName: REGISTERED[clientId] } as Awaited<ReturnType<NonNullable<Grants>['lookupClient']>>) : null,
});

describe('connectedAssistants', () => {
  it('names each assistant once, since its oldest grant, in milliseconds, oldest first', async () => {
    const list = [
      { clientId: 'https://chatgpt.com/oauth/client.json', createdAt: 1_766_000_000 },
      { clientId: 'https://claude.ai/oauth/mcp-oauth-client-metadata', createdAt: 1_765_000_000 },
      { clientId: 'https://claude.ai/oauth/mcp-oauth-client-metadata', createdAt: 1_764_000_000 },
      { clientId: 'https://chatgpt.com/oauth/codex/client.json', createdAt: 1_767_000_000 },
    ];
    expect(await connectedAssistants(grants(list), CARMEN)).toEqual([
      { name: 'Claude', since: 1_764_000_000_000 },
      { name: 'ChatGPT', since: 1_766_000_000_000 },
      { name: 'Codex', since: 1_767_000_000_000 },
    ]);
  });

  it('uses the name a registered client gave, and something sensible when there is none', async () => {
    const list = [
      { clientId: 'reg1', createdAt: 1 },
      { clientId: 'reg2', createdAt: 2 },
      { clientId: 'reg3', createdAt: 3 },
      { clientId: 'https://agent.example.org/client.json', createdAt: 4 },
    ];
    expect((await connectedAssistants(grants(list), CARMEN)).map((a) => a.name)).toEqual([
      'Claude',
      'Le Chat',
      'MCP',
      'agent.example.org',
    ]);
  });

  it('is empty without grants, without the provider, or when listing fails', async () => {
    expect(await connectedAssistants(grants([]), CARMEN)).toEqual([]);
    expect(await connectedAssistants(undefined, CARMEN)).toEqual([]);
    const broken = { listUserGrants: async () => { throw new Error('KV down'); } } as unknown as Grants;
    expect(await connectedAssistants(broken, CARMEN)).toEqual([]);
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
    expect(await res!.json()).toMatchObject({ assistants: [] });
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
