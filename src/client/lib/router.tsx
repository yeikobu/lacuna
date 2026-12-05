// The dashboard's sections, each at its own address under /app/ (the Worker serves app/index.html for them).
// A tiny history router: links stay real links (open in a new tab, copy the address), plain clicks navigate here.

import { useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';

// The addresses are the same in both languages; the names are in the catalogues (i18n, `routes`).
export const ROUTES = {
  inicio: { path: '/app/' },
  palabras: { path: '/app/palabras' },
  progreso: { path: '/app/progreso' },
  conectar: { path: '/app/conectar' },
  ajustes: { path: '/app/ajustes' },
  /** The usage panel, for the administrator only (task 5.4). */
  uso: { path: '/app/uso' },
} as const;

export type Route = keyof typeof ROUTES;

function routeOf(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  for (const [route, { path }] of Object.entries(ROUTES) as [Route, (typeof ROUTES)[Route]][]) {
    if (path.replace(/\/+$/, '') === clean) return route;
  }
  return 'inicio';
}

const CHANGE = 'lacuna:navigate';
const subscribe = (notify: () => void) => {
  window.addEventListener('popstate', notify);
  window.addEventListener(CHANGE, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(CHANGE, notify);
  };
};
const snapshot = () => window.location.pathname;

/** True once the learner has moved between sections: from then on each page takes focus when it opens. */
let moved = false;
export const hasNavigated = () => moved;

export function useRoute(): Route {
  return routeOf(useSyncExternalStore(subscribe, snapshot));
}

/** Goes to a section (and an optional query, such as "?estado=due"), at the top of the page. */
export function navigate(route: Route, search = '') {
  const target = ROUTES[route].path + search;
  if (target !== window.location.pathname + window.location.search) window.history.pushState(null, '', target);
  moved = true;
  window.scrollTo({ top: 0, behavior: 'instant' });
  window.dispatchEvent(new Event(CHANGE));
}

interface LinkProps {
  to: Route;
  search?: string;
  className?: string;
  children: ReactNode;
  /** Marks the link of the section on screen (aria-current="page"). */
  current?: boolean;
}

export function Link({ to, search = '', className, children, current }: LinkProps) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab, new window…
    e.preventDefault();
    navigate(to, search);
  };
  return (
    <a href={ROUTES[to].path + search} className={className} onClick={onClick} aria-current={current ? 'page' : undefined}>
      {children}
    </a>
  );
}
