// The interface language (task 4.7): Spanish or English. The browser's language decides until the learner
// picks one (in Ajustes or on the landing); the choice lives in a cookie so the Worker's pages (the landing
// redirect, /authorize, sign-in notices, the CSV) read it too. Paths stay the same in both languages.

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = 'lacuna-lang';
/** A year: the choice is a preference, not a session. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const isLocale = (value: unknown): value is Locale => value === 'es' || value === 'en';

/** Spanish when the first language is Spanish (es, es-ES, es-419…), English for any other language. */
export function localeFromLanguage(tag: string): Locale {
  return /^es\b/i.test(tag.trim()) ? 'es' : 'en';
}

/** The first language of an Accept-Language header, by q; null when there is none (crawlers send none). */
export function localeFromAcceptLanguage(header: string | null): Locale | null {
  if (!header?.trim()) return null;
  const ranked = header
    .split(',')
    .map((part, i) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { tag: tag.trim(), q: q ? Number(q.slice(2)) : 1, i };
    })
    .filter((x) => x.tag && x.tag !== '*' && Number.isFinite(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return ranked[0] ? localeFromLanguage(ranked[0].tag) : null;
}

/** The language the learner chose, from a Cookie header or document.cookie. */
export function localeFromCookie(cookies: string | null): Locale | null {
  const match = cookies?.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`));
  return match && isLocale(match[1]) ? match[1] : null;
}

/** The language for a request: the chosen one, else the browser's, else Spanish. */
export function requestLocale(request: Request): Locale {
  return (
    localeFromCookie(request.headers.get('Cookie')) ??
    localeFromAcceptLanguage(request.headers.get('Accept-Language')) ??
    'es'
  );
}

/** The cookie that keeps the choice. Not HttpOnly: the app reads and writes it too. */
export function localeCookie(locale: Locale, secure: boolean): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;
}
