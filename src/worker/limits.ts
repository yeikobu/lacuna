// Usage limits per user (task 5.3): they stop abuse and keep Lacuna free, set far above what anyone who
// practises for real reaches. They are configuration, not code: LIMIT_WORDS_PER_DAY and LIMIT_WORDS_TOTAL
// in wrangler.jsonc ("vars"), and the MCP_LIMITER binding for requests per minute ("ratelimits").
//
// When a limit is reached the tool says so in a message Claude can pass on aloud, in the learner's language.

export interface Limits {
  /** New words saved in the last 24 hours. */
  wordsPerDay: number;
  /** Words in the deck. */
  wordsTotal: number;
}

export const DEFAULT_LIMITS: Limits = { wordsPerDay: 200, wordsTotal: 20_000 };

export interface LimitsEnv {
  LIMIT_WORDS_PER_DAY?: string;
  LIMIT_WORDS_TOTAL?: string;
}

/** A whole number above zero, or the default: a typo in the config never turns a limit off. */
function positive(value: string | undefined, fallback: number): number {
  const n = Number(value?.trim());
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function limitsFrom(env: LimitsEnv): Limits {
  return {
    wordsPerDay: positive(env.LIMIT_WORDS_PER_DAY, DEFAULT_LIMITS.wordsPerDay),
    wordsTotal: positive(env.LIMIT_WORDS_TOTAL, DEFAULT_LIMITS.wordsTotal),
  };
}

/** What Claude reads when a word can't be saved; it says what to tell the learner and not to retry. */
export const LIMIT_MESSAGES = {
  wordsPerDay: (limit: number) =>
    `Not saved: the learner has saved ${limit} new words in the last 24 hours, the most Lacuna allows in a day. ` +
    "Don't retry. Tell them in one short sentence, in their language, that the words they saved today are kept " +
    'and they can save new ones again tomorrow. Then carry on with the conversation.',
  wordsTotal: (limit: number) =>
    `Not saved: the learner has ${limit} words saved, the most Lacuna keeps. Don't retry. Tell them in one short ` +
    'sentence, in their language, that to save new words they can delete some they already know from their ' +
    'Lacuna dashboard. Then carry on with the conversation.',
  requestsPerMinute:
    "Not done: too many requests to Lacuna in the last minute. Don't retry straight away. Tell the learner in one " +
    'short sentence, in their language, to wait a minute, then carry on with the conversation without Lacuna for now.',
} as const;
