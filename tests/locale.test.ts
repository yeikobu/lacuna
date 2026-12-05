// The interface language (task 4.7): the learner's choice (a cookie), else the browser's first language.

import { describe, expect, it } from 'vitest';
import {
  localeCookie,
  localeFromAcceptLanguage,
  localeFromCookie,
  localeFromLanguage,
  requestLocale,
} from '../src/shared/locale';
import { wordsCsv } from '../src/worker/words';

describe('localeFromAcceptLanguage', () => {
  it('is Spanish when the first language is Spanish, English for any other', () => {
    expect(localeFromAcceptLanguage('es-ES,es;q=0.9,en;q=0.8')).toBe('es');
    expect(localeFromAcceptLanguage('es-419')).toBe('es');
    expect(localeFromAcceptLanguage('en-US,en;q=0.9')).toBe('en');
    expect(localeFromAcceptLanguage('pt-BR,es;q=0.8')).toBe('en');
  });

  it('ranks by q, then by order', () => {
    expect(localeFromAcceptLanguage('en;q=0.5, es-MX;q=0.9')).toBe('es');
    expect(localeFromAcceptLanguage('fr;q=0, es')).toBe('es');
  });

  it('says nothing when there is no language (crawlers, or "*")', () => {
    expect(localeFromAcceptLanguage(null)).toBeNull();
    expect(localeFromAcceptLanguage('')).toBeNull();
    expect(localeFromAcceptLanguage('*')).toBeNull();
  });

  it('does not take "estonian" or "e" for Spanish', () => {
    expect(localeFromLanguage('et')).toBe('en');
    expect(localeFromLanguage('esperanto')).toBe('en');
  });
});

describe('the language cookie', () => {
  it('reads the choice among other cookies, and ignores unknown values', () => {
    expect(localeFromCookie('a=1; lacuna-lang=en; b=2')).toBe('en');
    expect(localeFromCookie('lacuna-lang=es')).toBe('es');
    expect(localeFromCookie('lacuna-lang=fr')).toBeNull();
    expect(localeFromCookie('xlacuna-lang=en')).toBeNull();
    expect(localeFromCookie(null)).toBeNull();
  });

  it('is kept for a year on the whole site, Secure on https', () => {
    expect(localeCookie('en', true)).toBe('lacuna-lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
    expect(localeCookie('es', false)).not.toContain('Secure');
  });

  it('wins over the browser language; Spanish when there is neither', () => {
    const request = (headers: Record<string, string>) => new Request('https://lacuna-app.com/', { headers });
    expect(requestLocale(request({ Cookie: 'lacuna-lang=es', 'Accept-Language': 'en' }))).toBe('es');
    expect(requestLocale(request({ 'Accept-Language': 'en' }))).toBe('en');
    expect(requestLocale(request({}))).toBe('es');
  });
});

describe('the CSV in English', () => {
  it('names the columns, statuses and kinds in English', () => {
    const row = {
      term: 'run out of', kind: 'phrasal_verb', meaning: 'use all of something', translation: null, example: null,
      context: null, notes: null, status: 'review' as const, createdAt: 0, dueAt: 0, lastReviewedAt: null, reps: 2, lapses: 0,
    };
    const [header, line] = wordsCsv([row], { separator: ',', timeZone: 'UTC', locale: 'en' }).replace(/^﻿/, '').split('\r\n');
    expect(header).toBe('Term,Kind,Meaning,Translation,Example,Context,Notes,Status,Saved,Last review,Next review,Reviews,Mistakes');
    expect(line).toContain('run out of,phrasal verb,use all of something');
    expect(line).toContain(',Learned,');
  });
});
