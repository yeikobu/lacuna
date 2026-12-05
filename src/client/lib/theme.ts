// Light or dark: the system's, until the learner picks one with the switch (sidebar, Ajustes). The choice
// lives in this browser (localStorage) and is applied before the first paint by a line in app/index.html.

import { useCallback, useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'lacuna-theme';
const CHANGE = 'lacuna:theme';
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

function chosen(): Theme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null; // storage blocked: follow the system
  }
}

const current = (): Theme => chosen() ?? (systemDark().matches ? 'dark' : 'light');

function subscribe(notify: () => void) {
  const media = systemDark();
  media.addEventListener('change', notify);
  window.addEventListener(CHANGE, notify);
  return () => {
    media.removeEventListener('change', notify);
    window.removeEventListener(CHANGE, notify);
  };
}

/** Switches every colour at once: no element fades on its own timing while the palette changes. The
 *  switches themselves keep their transitions: the sun turning into a moon is the one thing that moves. */
function apply(theme: Theme) {
  const pause = document.createElement('style');
  pause.textContent = '*:not(.switch, .switch *), *::before, *::after { transition: none !important; }';
  document.head.append(pause);
  document.documentElement.dataset.theme = theme;
  void getComputedStyle(document.body).color; // let the new colours land before transitions come back
  requestAnimationFrame(() => pause.remove());
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(subscribe, current);
  const toggle = useCallback(() => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // not kept for next time, but it still changes now
    }
    apply(next);
    window.dispatchEvent(new Event(CHANGE));
  }, []);
  return [theme, toggle];
}
