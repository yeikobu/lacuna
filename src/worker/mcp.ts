import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { READY, READY_LESSONS } from '../shared/lessons';
import type { UserSettings } from '../shared/types';
import { type Deck, present } from './deck';
import { instructionsFor, translationFieldDescription } from './instructions';
import { DEFAULT_LIMITS, LIMIT_MESSAGES, type Limits } from './limits';

const text = (value: unknown) => ({
  content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value) }],
});
const failure = (message: string) => ({ ...text(message), isError: true });

/**
 * Every tool says what it does to the deck, as the Claude connectors directory requires: a title plus
 * readOnlyHint, and destructiveHint for those that write. None reaches outside Lacuna (openWorldHint false).
 * Saving a word or recording a review only adds; editing and deleting change or remove what was there.
 */
const READS = { readOnlyHint: true, openWorldHint: false } as const;
const ADDS = { readOnlyHint: false, destructiveHint: false, openWorldHint: false } as const;
const CHANGES = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false } as const;

const optionalText = (max: number, description: string) =>
  z.string().trim().max(max).optional().describe(description);

/** Fields of a saved word; the translation is described in the learner's own language. */
const wordFieldsFor = (settings: UserSettings) => ({
  meaning: z.string().trim().min(1).max(500).describe('Short, simple English definition.'),
  translation: optionalText(300, translationFieldDescription(settings)),
  example: optionalText(500, 'A natural example sentence using the term.'),
  context: optionalText(500, 'What the learner was trying to say, or the sentence where they needed it.'),
  kind: z
    .enum(['word', 'phrasal_verb', 'collocation', 'idiom', 'expression', 'grammar'])
    .optional()
    .describe('What kind of item this is.'),
  notes: optionalText(500, 'Pronunciation tips, register, false friends or common mistakes.'),
});

export interface ServerOptions {
  /** How many words a user may save (task 5.3). */
  limits?: Limits;
  /** This user went over the requests-per-minute limit: every tool says so instead of running. */
  overRequestLimit?: boolean;
}

/**
 * An MCP server bound to one user's deck: every tool reads and writes only that deck. The instructions and
 * field descriptions follow the user's settings (native language, level).
 */
export function createServer(deck: Deck, settings: UserSettings, options: ServerOptions = {}): McpServer {
  const limits = options.limits ?? DEFAULT_LIMITS;
  const wordFields = wordFieldsFor(settings);
  // Over the per-minute limit, a tool answers with what to tell the learner instead of running.
  const guard =
    <A extends unknown[], R>(run: (...args: A) => Promise<R>) =>
    async (...args: A) =>
      options.overRequestLimit ? failure(LIMIT_MESSAGES.requestsPerMinute) : run(...args);
  const server = new McpServer(
    { name: 'lacuna', title: 'Lacuna: vocabulary trainer', version: '0.1.0' },
    { instructions: instructionsFor(settings) },
  );

  server.registerTool(
    'get_practice_words',
    {
      title: 'Get words to practise',
      description:
        "Words due for review now (oldest due first) plus a few new words not practised yet. Call once at the start of a practice conversation. New words respect the learner's daily limit (new_words_left_today); due reviews are never limited.",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(30).default(8).describe('Maximum due reviews to return.'),
        new_words: z.number().int().min(0).max(10).default(3).describe('Maximum new words to introduce.'),
      }),
      annotations: READS,
    },
    guard(async ({ limit, new_words }) => text(await deck.practiceQueue(limit, new_words))),
  );

  server.registerTool(
    'add_word',
    {
      title: 'Save a word or expression',
      description:
        'Save vocabulary the learner was missing. If it is already saved, nothing changes and the existing entry is returned with already_saved: true.',
      inputSchema: z.object({
        term: z.string().trim().min(1).max(120).describe('The English word or expression, e.g. "run out of".'),
        ...wordFields,
      }),
      // Saving a word already saved returns it unchanged.
      annotations: { ...ADDS, idempotentHint: true },
    },
    guard(async (fields) => {
      // A word already saved is returned as it is: only new ones count towards the limits.
      if (!(await deck.findByTerm(fields.term))) {
        const { lastDay, total } = await deck.wordCounts();
        if (total >= limits.wordsTotal) return failure(LIMIT_MESSAGES.wordsTotal(limits.wordsTotal));
        if (lastDay >= limits.wordsPerDay) return failure(LIMIT_MESSAGES.wordsPerDay(limits.wordsPerDay));
      }
      const { row, created } = await deck.add(fields);
      return text({ already_saved: !created, word: present(row) });
    }),
  );

  server.registerTool(
    'review_word',
    {
      title: 'Record how a word went',
      description:
        'Record the learner\'s performance on a word and schedule its next review. Rating: 1 forgot / could not produce it, 2 hard (hints, long hesitation, small misuse), 3 good (correct), 4 easy (instant and natural).',
      inputSchema: z.object({
        id: z.number().int().positive().describe('Word id from get_practice_words, add_word or search_words.'),
        rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
        mode: z
          .enum(['production', 'recognition'])
          .default('production')
          .describe('production: they used it themselves. recognition: they only understood or explained it.'),
        note: optionalText(300, 'Optional: what went wrong or right, e.g. "said *run off of*".'),
      }),
      annotations: { ...ADDS, idempotentHint: false },
    },
    guard(async ({ id, rating, mode, note }) => {
      const result = await deck.review(id, rating, mode, note);
      return result ? text(result) : failure(`No word with id ${id}.`);
    }),
  );

  server.registerTool(
    'search_words',
    {
      title: 'Search saved words',
      description:
        'Search saved vocabulary by term, meaning, translation or example. Without a query, lists the most recently added words.',
      inputSchema: z.object({
        query: z.string().trim().max(120).optional(),
        limit: z.number().int().min(1).max(50).default(15),
      }),
      annotations: READS,
    },
    guard(async ({ query, limit }) => text(await deck.search(query, limit))),
  );

  server.registerTool(
    'update_word',
    {
      title: 'Edit a saved word',
      description:
        'Fix or improve a saved entry, or pause it (suspended: true) so it stops coming up. Only the fields given change.',
      inputSchema: z.object({
        id: z.number().int().positive(),
        term: z.string().trim().min(1).max(120).optional(),
        meaning: wordFields.meaning.optional(),
        translation: wordFields.translation,
        example: wordFields.example,
        context: wordFields.context,
        kind: wordFields.kind,
        notes: wordFields.notes,
        suspended: z.boolean().optional(),
      }),
      annotations: CHANGES,
    },
    guard(async ({ id, ...patch }) => {
      if (patch.term) {
        const clash = await deck.findByTerm(patch.term);
        if (clash && clash.id !== id) return failure(`"${clash.term}" is already saved with id ${clash.id}.`);
      }
      const row = await deck.update(id, patch);
      return row ? text(present(row)) : failure(`No word with id ${id}.`);
    }),
  );

  server.registerTool(
    'delete_word',
    {
      title: 'Delete a saved word',
      description: 'Permanently delete a word and its review history. Only when the learner asks for it.',
      inputSchema: z.object({ id: z.number().int().positive() }),
      annotations: CHANGES,
    },
    guard(async ({ id }) => {
      const word = await deck.get(id);
      if (!word) return failure(`No word with id ${id}.`);
      await deck.delete(id);
      return text(`Deleted "${word.term}".`);
    }),
  );

  server.registerTool(
    'get_stats',
    {
      title: 'Learning progress',
      description: 'Totals by status, reviews done recently, 30-day success rate and the most forgotten words.',
      inputSchema: z.object({}),
      annotations: READS,
    },
    guard(async () => text(await deck.stats())),
  );

  server.registerTool(
    'record_lesson',
    {
      title: 'Record how a lesson went',
      description:
        "Record the result of one of Lacuna's lessons after its role-play: how many of the mission's goals the learner really met. With all of them the lesson is passed; otherwise it stays to try again. The best attempt is kept.",
      inputSchema: z.object({
        lesson: z.enum(READY_LESSONS).describe('Lesson id, as given in the practice script.'),
        goals_met: z.number().int().min(0).max(10).describe('Goals of the mission the learner met in this attempt.'),
      }),
      annotations: { ...ADDS, idempotentHint: false },
    },
    guard(async ({ lesson, goals_met }) => {
      const goals = READY[lesson].goals;
      if (goals_met > goals) return failure(`This lesson has ${goals} goals.`);
      const { status, goalsMet, attempts } = await deck.lessons.record(lesson, goals_met);
      return text({ lesson, status, goals, best_goals_met: goalsMet, attempts });
    }),
  );

  return server;
}
