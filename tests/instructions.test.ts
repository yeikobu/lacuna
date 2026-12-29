// MCP instructions from the user's settings (task 4.2): the language Claude translates and explains in,
// and how it adapts to the learner's level.

import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { describe, expect, it } from 'vitest';
import { LEVELS, NATIVE_LANGUAGES, type UserSettings } from '../src/shared/types';
import type { Deck } from '../src/worker/deck';
import { instructionsFor, LANGUAGE_NAMES } from '../src/worker/instructions';
import { createServer } from '../src/worker/mcp';

const settings = (overrides: Partial<UserSettings> = {}): UserSettings => ({
  nativeLanguage: 'es',
  targetLanguage: 'en',
  level: 'intermediate',
  newPerDay: 5,
  ...overrides,
});

/** What a client sees on connecting: the instructions and add_word's translation field. No tool is called. */
async function connect(s: UserSettings) {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer({} as Deck, s).connect(serverSide);
  const client = new Client({ name: 'instructions-test', version: '1' });
  await client.connect(clientSide);
  const { tools } = await client.listTools();
  const addWord = tools.find((t) => t.name === 'add_word')!;
  const translation = (addWord.inputSchema.properties as Record<string, { description?: string }>).translation;
  return { instructions: client.getInstructions() ?? '', translation: translation?.description, tools };
}

describe('instructions', () => {
  it('a Portuguese speaker gets translations and explanations in Portuguese', async () => {
    const { instructions, translation } = await connect(settings({ nativeLanguage: 'pt' }));
    expect(instructions).toContain('Portuguese speaker practising spoken English');
    expect(instructions).toContain('Explain words and mistakes briefly in Portuguese');
    expect(instructions).toContain('uses a Portuguese word');
    expect(instructions).not.toContain('Spanish');
    expect(translation).toBe('Portuguese equivalent(s).');
  });

  it('a Spanish speaker keeps getting Spanish', async () => {
    const { instructions, translation } = await connect(settings());
    expect(instructions).toContain('Spanish speaker practising spoken English');
    expect(translation).toBe('Spanish equivalent(s).');
  });

  it('adapts to the level', () => {
    const beginner = instructionsFor(settings({ level: 'beginner', nativeLanguage: 'fr' }));
    expect(beginner).toContain('beginner (CEFR A1–A2)');
    expect(beginner).toContain('slowly, in short, simple sentences');
    expect(beginner).toContain('briefly in French');

    const advanced = instructionsFor(settings({ level: 'advanced', nativeLanguage: 'de' }));
    expect(advanced).toContain('advanced (CEFR C1–C2)');
    expect(advanced).toContain('Explain in English, adding the German translation');
    expect(advanced).not.toContain('slowly');
  });

  it('without settings, asks Claude to find out and points to the dashboard', async () => {
    const { instructions, translation } = await connect(settings({ nativeLanguage: null, level: null }));
    expect(instructions).toContain('Their native language is not set');
    expect(instructions).toContain('Their level is not set yet');
    expect(instructions).toContain('lacuna-app.com');
    expect(instructions).not.toMatch(/undefined|null/);
    expect(translation).toBe("Equivalent(s) in the learner's native language.");
  });

  it('names every offered language, at every level', () => {
    for (const code of NATIVE_LANGUAGES) {
      expect(LANGUAGE_NAMES[code], code).toMatch(/^[A-Z][a-z]+$/);
      for (const level of LEVELS) {
        const text = instructionsFor(settings({ nativeLanguage: code, level }));
        expect(text, `${code}/${level}`).toContain(`${LANGUAGE_NAMES[code]} speaker`);
        expect(text).not.toMatch(/undefined|null/);
      }
    }
  });

  // The Claude connectors directory flags any tool without a title and readOnlyHint or destructiveHint.
  it('every tool has a title and says whether it reads, adds or changes', async () => {
    const { tools } = await connect(settings());
    expect(tools).toHaveLength(8);
    for (const tool of tools) {
      expect(tool.name.length, tool.name).toBeLessThanOrEqual(64);
      expect(tool.title, tool.name).toBeTruthy();
      expect(tool.annotations?.openWorldHint, tool.name).toBe(false);
      const { readOnlyHint, destructiveHint } = tool.annotations ?? {};
      expect(typeof readOnlyHint, tool.name).toBe('boolean');
      if (!readOnlyHint) expect(typeof destructiveHint, tool.name).toBe('boolean');
    }
    const hints = Object.fromEntries(tools.map((t) => [t.name, t.annotations]));
    for (const name of ['get_practice_words', 'search_words', 'get_stats']) expect(hints[name]?.readOnlyHint).toBe(true);
    for (const name of ['add_word', 'review_word', 'record_lesson']) expect(hints[name]?.destructiveHint).toBe(false);
    for (const name of ['update_word', 'delete_word']) expect(hints[name]?.destructiveHint).toBe(true);
  });

  // The directory asks that tool descriptions hold no instructions about other tools; that guidance lives in
  // the server instructions instead.
  it('tool descriptions never send the model to another tool', async () => {
    const { tools, instructions } = await connect(settings());
    const names = tools.map((t) => t.name);
    for (const tool of tools) {
      for (const other of names) if (other !== tool.name) expect(tool.description, tool.name).not.toContain(other);
    }
    expect(instructions).toContain('If add_word answers already_saved');
  });
});
