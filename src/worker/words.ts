// Editing words from the dashboard (task 4.5) and exporting them to CSV (task 4.6).

import { KIND_LABELS, STATUS_LABELS } from '../shared/labels';
import type { Locale } from '../shared/locale';
import type { WordStatus } from '../shared/types';
import type { WordFields } from './deck';

export const KINDS = ['word', 'phrasal_verb', 'collocation', 'idiom', 'expression', 'grammar'] as const;

/** The same limits the MCP tools apply (src/worker/mcp.ts). */
const LIMITS = { term: 120, meaning: 500, translation: 300, example: 500, context: 500, notes: 500 } as const;

export type WordPatch = Partial<WordFields> & { suspended?: boolean };

/** Checks an edit from the dashboard; returns the clean patch or an error message. */
export function parseWordPatch(body: unknown): WordPatch | string {
  if (!body || typeof body !== 'object') return 'Send a JSON object.';
  const input = body as Record<string, unknown>;
  const patch: WordPatch = {};
  for (const [field, max] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    const value = input[field];
    if (value === undefined) continue;
    if (typeof value !== 'string') return `${field} must be text.`;
    if (value.trim().length > max) return `${field} is longer than ${max} characters.`;
    if ((field === 'term' || field === 'meaning') && !value.trim()) return `${field} cannot be empty.`;
    patch[field] = value;
  }
  if (input.kind !== undefined) {
    if (input.kind !== '' && !(KINDS as readonly unknown[]).includes(input.kind)) return 'kind is not one of the known kinds.';
    patch.kind = input.kind as string;
  }
  if (input.suspended !== undefined) {
    if (typeof input.suspended !== 'boolean') return 'suspended must be true or false.';
    patch.suspended = input.suspended;
  }
  if (Object.keys(patch).length === 0) return 'Nothing to change.';
  return patch;
}

// ---------------------------------------------------------------------------------------------
// CSV

export interface ExportRow {
  term: string;
  kind: string | null;
  meaning: string;
  translation: string | null;
  example: string | null;
  context: string | null;
  notes: string | null;
  status: WordStatus;
  createdAt: number;
  dueAt: number;
  lastReviewedAt: number | null;
  reps: number;
  lapses: number;
}

const HEADER: Record<Locale, string[]> = {
  es: [
    'Término', 'Tipo', 'Significado', 'Traducción', 'Ejemplo', 'Contexto', 'Notas',
    'Estado', 'Guardada', 'Último repaso', 'Próximo repaso', 'Repasos', 'Fallos',
  ],
  en: [
    'Term', 'Kind', 'Meaning', 'Translation', 'Example', 'Context', 'Notes',
    'Status', 'Saved', 'Last review', 'Next review', 'Reviews', 'Mistakes',
  ],
};

/** The file's name, in the interface language. */
export const csvFilename = (locale: Locale, day: string) => `lacuna-${locale === 'es' ? 'palabras' : 'words'}-${day}.csv`;

export interface CsvOptions {
  /** ';' where the reader's locale writes decimals with a comma (what Excel expects there), else ','. */
  separator: ',' | ';';
  /** IANA time zone for the dates; an unknown one falls back to UTC. */
  timeZone: string;
  /** The language of the header, statuses and kinds; Spanish if omitted. */
  locale?: Locale;
}

/**
 * The whole deck as CSV, ready for Excel, Numbers, Google Sheets or Anki: a UTF-8 BOM (so Excel reads
 * accents right), CRLF line ends, RFC 4180 quoting, dates as YYYY-MM-DD HH:MM in the reader's time zone.
 */
export function wordsCsv(rows: ExportRow[], options: CsvOptions): string {
  const date = dateFormatter(options.timeZone);
  const locale = options.locale ?? 'es';
  const kinds = KIND_LABELS[locale];
  const lines = [HEADER[locale], ...rows.map((r) => [
    r.term,
    r.kind ? (kinds[r.kind] ?? r.kind) : '',
    r.meaning,
    r.translation ?? '',
    r.example ?? '',
    r.context ?? '',
    r.notes ?? '',
    STATUS_LABELS[locale][r.status],
    date(r.createdAt),
    r.lastReviewedAt ? date(r.lastReviewedAt) : '',
    r.status === 'new' || r.status === 'suspended' ? '' : date(r.dueAt),
    String(r.reps),
    String(r.lapses),
  ])];
  return '﻿' + lines.map((cells) => cells.map((c) => cell(c, options.separator)).join(options.separator)).join('\r\n') + '\r\n';
}

function cell(value: string, separator: string): string {
  // A spreadsheet runs a cell that starts with = + @ (or - before a non-letter) as a formula: keep it text.
  const safe = /^[=+@\t\r]|^-(?![\p{L}])/u.test(value) ? `'${value}` : value;
  return /["\r\n]/.test(safe) || safe.includes(separator) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function dateFormatter(timeZone: string): (ms: number) => string {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
  } catch {
    return dateFormatter('UTC');
  }
  return (ms) => {
    const p = Object.fromEntries(format.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
  };
}
