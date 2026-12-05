import { LOCALES, type Locale } from '../../shared/locale';
import { useT } from '../i18n';
import { setLocale, useLocale } from '../lib/locale';

/** Each language in its own name, so it is found whichever one is on screen. */
const NAMES: Record<Locale, string> = { es: 'Español', en: 'English' };

/** Lacuna's language (task 4.7): the whole app switches at once and the choice is kept in a cookie. */
export function LanguageSwitch() {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="segmented" role="group" aria-label={t.settings.language}>
      {LOCALES.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)}>
          {NAMES[l]}
        </button>
      ))}
    </div>
  );
}
