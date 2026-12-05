// Names for a word's status and kind, shared by the dashboard and the CSV export.

import type { Locale } from './locale';
import type { WordStatus } from './types';

export const STATUS_LABELS: Record<Locale, Record<WordStatus, string>> = {
  es: { new: 'Nueva', learning: 'Aprendiendo', review: 'Consolidada', suspended: 'Pausada' },
  en: { new: 'New', learning: 'Learning', review: 'Learned', suspended: 'Paused' },
};

/** Lower case, as they read inside a sentence or a list row. */
export const KIND_LABELS: Record<Locale, Record<string, string>> = {
  es: {
    word: 'palabra',
    phrasal_verb: 'phrasal verb',
    collocation: 'colocación',
    idiom: 'expresión idiomática',
    expression: 'expresión',
    grammar: 'gramática',
  },
  en: {
    word: 'word',
    phrasal_verb: 'phrasal verb',
    collocation: 'collocation',
    idiom: 'idiom',
    expression: 'expression',
    grammar: 'grammar',
  },
};
