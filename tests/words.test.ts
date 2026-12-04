// Editing, pausing and deleting words from the dashboard (task 4.5) and the CSV export (task 4.6).

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { handleApi } from '../src/worker/api';
import { asUserId, Deck } from '../src/worker/deck';
import { sessionCookie } from '../src/worker/session';
import { parseWordPatch, wordsCsv, type ExportRow } from '../src/worker/words';
import { testDatabase } from './helpers';

const SECRET = 'words-test-session-secret-0123456789ab';
const ANA = asUserId('ana');
const BEN = asUserId('ben');

let db: D1Database;
let dispose: () => Promise<void>;
let anaWord: number;
let benWord: number;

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
  const ana = new Deck(db, ANA);
  anaWord = (await ana.add({ term: 'run out of', meaning: 'use all of something', translation: 'quedarse sin' })).row.id;
  await ana.add({ term: 'figure out', meaning: 'understand' });
  benWord = (await new Deck(db, BEN).add({ term: 'take a breather', meaning: 'rest for a bit' })).row.id;
});

async function call(userId: string, method: string, path: string, body?: unknown, origin = 'https://lacuna.test') {
  const cookie = (await sessionCookie(new Request('https://lacuna.test/'), SECRET, asUserId(userId))).split(';')[0]!;
  return (await handleApi(
    new Request(`https://lacuna.test${path}`, {
      method,
      headers: { Cookie: cookie, 'Content-Type': 'application/json', Origin: origin },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    { DB: db, SESSION_SECRET: SECRET, LOGIN_LIMITER: { limit: async () => ({ success: true }) } as RateLimit },
  ))!;
}

describe('parseWordPatch', () => {
  it('keeps the fields given and checks them', () => {
    expect(parseWordPatch({ meaning: 'new', suspended: true, kind: 'idiom' })).toEqual({ meaning: 'new', suspended: true, kind: 'idiom' });
    expect(parseWordPatch({ kind: '' })).toEqual({ kind: '' });
  });

  it.each([
    ['nothing', {}],
    ['an empty term', { term: '  ' }],
    ['an empty meaning', { meaning: '' }],
    ['a long term', { term: 'x'.repeat(121) }],
    ['an unknown kind', { kind: 'slang' }],
    ['a non-boolean pause', { suspended: 'yes' }],
    ['a number for text', { notes: 3 }],
    ['not an object', null],
  ])('refuses %s', (_, body) => {
    expect(typeof parseWordPatch(body)).toBe('string');
  });
});

describe('PATCH and DELETE /api/words/:id', () => {
  it('edits a word and returns it', async () => {
    const res = await call(ANA, 'PATCH', `/api/words/${anaWord}`, { meaning: 'have none left', notes: 'Stress on OUT' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: anaWord, meaning: 'have none left', notes: 'Stress on OUT', translation: 'quedarse sin' });
  });

  it('pauses and resumes', async () => {
    expect(await (await call(ANA, 'PATCH', `/api/words/${anaWord}`, { suspended: true })).json()).toMatchObject({ status: 'suspended' });
    expect(await (await call(ANA, 'PATCH', `/api/words/${anaWord}`, { suspended: false })).json()).toMatchObject({ status: 'new' });
  });

  it('clears an optional field with an empty string', async () => {
    expect(await (await call(ANA, 'PATCH', `/api/words/${anaWord}`, { translation: '' })).json()).toMatchObject({ translation: null });
  });

  it('refuses a term that is already saved, and bad input', async () => {
    const clash = await call(ANA, 'PATCH', `/api/words/${anaWord}`, { term: 'Figure  OUT' });
    expect(clash.status).toBe(409);
    expect(await clash.json()).toMatchObject({ error: 'duplicate_term' });
    expect((await call(ANA, 'PATCH', `/api/words/${anaWord}`, { meaning: '' })).status).toBe(400);
  });

  it("never touches another user's word", async () => {
    expect((await call(ANA, 'PATCH', `/api/words/${benWord}`, { meaning: 'hacked' })).status).toBe(404);
    expect((await call(ANA, 'DELETE', `/api/words/${benWord}`)).status).toBe(404);
    expect((await new Deck(db, BEN).get(benWord))?.meaning).toBe('rest for a bit');
  });

  it('refuses changes from another site', async () => {
    expect((await call(ANA, 'PATCH', `/api/words/${anaWord}`, { meaning: 'x' }, 'https://evil.example')).status).toBe(403);
    expect((await call(ANA, 'DELETE', `/api/words/${anaWord}`, undefined, 'https://evil.example')).status).toBe(403);
  });

  it('deletes a word with its reviews', async () => {
    const ana = new Deck(db, ANA);
    await ana.review(anaWord, 3, 'production', undefined);
    expect((await call(ANA, 'DELETE', `/api/words/${anaWord}`)).status).toBe(204);
    expect(await ana.get(anaWord)).toBeNull();
    const left = await db.prepare('SELECT COUNT(*) AS n FROM reviews WHERE word_id = ?').bind(anaWord).first<{ n: number }>();
    expect(left?.n).toBe(0);
    expect((await call(ANA, 'DELETE', `/api/words/${anaWord}`)).status).toBe(404);
  });
});

describe('GET /api/words.csv', () => {
  it("exports only the user's words, with a BOM and the chosen separator", async () => {
    const res = await call(ANA, 'GET', '/api/words.csv?sep=semicolon&tz=Europe/Madrid');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('Content-Disposition')).toMatch(/^attachment; filename="lacuna-palabras-\d{4}-\d{2}-\d{2}\.csv"$/);
    const bytes = new Uint8Array(await res.clone().arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = (await res.text()).replace(/^﻿/, '').trimEnd().split('\r\n');
    expect(lines[0]).toBe('Término;Tipo;Significado;Traducción;Ejemplo;Contexto;Notas;Estado;Guardada;Último repaso;Próximo repaso;Repasos;Fallos');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toMatch(/^run out of;;use all of something;quedarse sin;;;;Nueva;\d{4}-\d{2}-\d{2} \d{2}:\d{2};;;0;0$/);
    expect(lines.join()).not.toContain('take a breather');
  });

  it('quotes what needs quoting and keeps formulas as text', () => {
    const row: ExportRow = {
      term: '=HYPERLINK("x")', kind: 'idiom', meaning: 'a, b', translation: 'dice "hola"', example: 'line one\nline two',
      context: null, notes: '-ish', status: 'review', createdAt: Date.UTC(2026, 11, 4, 22, 30), dueAt: Date.UTC(2026, 11, 10, 9, 0),
      lastReviewedAt: Date.UTC(2026, 11, 5, 8, 0), reps: 3, lapses: 1,
    };
    const csv = wordsCsv([row], { separator: ',', timeZone: 'UTC' });
    const body = csv.replace(/^﻿/, '').split('\r\n')[1];
    expect(body).toBe(`"'=HYPERLINK(""x"")",expresión idiomática,"a, b","dice ""hola""","line one\nline two",,-ish,Consolidada,2026-12-04 22:30,2026-12-05 08:00,2026-12-10 09:00,3,1`);
  });

  it('writes dates in the given time zone, and UTC for an unknown one', () => {
    const row = { term: 't', kind: null, meaning: 'm', translation: null, example: null, context: null, notes: null,
      status: 'new' as const, createdAt: Date.UTC(2026, 11, 4, 23, 30), dueAt: 0, lastReviewedAt: null, reps: 0, lapses: 0 };
    expect(wordsCsv([row], { separator: ',', timeZone: 'America/Santiago' })).toContain('2026-12-04 20:30');
    expect(wordsCsv([row], { separator: ',', timeZone: 'Not/AZone' })).toContain('2026-12-04 23:30');
  });
});
