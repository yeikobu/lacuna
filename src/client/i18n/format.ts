// Dates in the interface language: British English for English (5 Dec), Spanish for Spanish (5 dic).

import type { Locale } from '../../shared/locale';

export { DAY, startOfDay } from '../lib/days';

export function formats(locale: Locale) {
  const tag = locale === 'en' ? 'en-GB' : 'es';
  return {
    /** "vie, 5 dic" / "Fri 5 Dec": a day in a chart's tooltip or table. */
    day: new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short' }),
    /** "5 dic" / "5 Dec". */
    short: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }),
    /** "dic" / "Dec": the activity calendar's months. */
    month: new Intl.DateTimeFormat(tag, { month: 'short' }),
    /** "5 de diciembre de 2026" / "5 December 2026". */
    long: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}
