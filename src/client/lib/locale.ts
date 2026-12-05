// The interface language in the app (task 4.7): the one chosen in Ajustes or on the landing (a cookie the
// Worker reads too), else the browser's. app/index.html sets <html lang> from the same rule before the first
// paint; changing it here re-renders every section at once.

import { useSyncExternalStore } from 'react';
import { localeCookie, localeFromCookie, localeFromLanguage, type Locale } from '../../shared/locale';

const CHANGE = 'lacuna:locale';

const browserLocale = (): Locale => localeFromLanguage(navigator.languages?.[0] ?? navigator.language ?? 'es');

export const currentLocale = (): Locale => localeFromCookie(document.cookie) ?? browserLocale();

function subscribe(notify: () => void) {
  window.addEventListener(CHANGE, notify);
  window.addEventListener('languagechange', notify);
  return () => {
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener('languagechange', notify);
  };
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, currentLocale);
}

export function setLocale(locale: Locale) {
  document.cookie = localeCookie(locale, window.location.protocol === 'https:');
  document.documentElement.lang = locale;
  window.dispatchEvent(new Event(CHANGE));
}
