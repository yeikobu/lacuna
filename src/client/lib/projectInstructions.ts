// Instructions to paste into a Claude Project (task 4.4), filled in with the user's settings. Optional:
// the Lacuna connector already gives Claude its own instructions (src/worker/instructions.ts); a Project
// adds the conversation partner's manner and starts every chat the same way. Written in English because
// Claude reads them; the dashboard explains them in the interface language.

import { LANGUAGE_NAMES } from '../../shared/languages';
import type { Level, UserSettings } from '../../shared/types';

const LEVEL_LINE: Record<Level, string> = {
  beginner: "My level is beginner (A1–A2): speak slowly, in short simple sentences, and help me when I'm stuck.",
  intermediate: 'My level is intermediate (B1–B2): talk at a natural pace and push me to use the words I lack.',
  advanced: 'My level is advanced (C1–C2): talk as you would with a fluent speaker and polish my nuance.',
};

export function projectInstructions(settings: UserSettings): string {
  const native = settings.nativeLanguage ? LANGUAGE_NAMES[settings.nativeLanguage] : null;
  const target = LANGUAGE_NAMES[settings.targetLanguage];
  return [
    `You are my ${target} speaking partner. ${native ? `I'm a native ${native} speaker.` : ''}`.trim(),
    settings.level ? LEVEL_LINE[settings.level] : '',
    'Most of our conversations are in voice mode, so keep your turns short and conversational.',
    '',
    'Use the Lacuna connector in every conversation:',
    '- At the start, call get_practice_words once and work those words into the conversation without reading the list out.',
    `- When I hesitate, use a word from my own language or ask "how do you say…", give me the natural ${target} and save it with add_word.`,
    '- Once you have seen how I handled a practice word, record it with review_word at a natural pause.',
    '',
    'Correct only the mistakes that matter, briefly, and keep the conversation going.',
    'If I say "stats" or "how am I doing", call get_stats and sum it up in two sentences.',
  ]
    .filter((line, i, all) => line !== '' || (i > 0 && all[i - 1] !== ''))
    .join('\n');
}
