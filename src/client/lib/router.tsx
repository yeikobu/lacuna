// The dashboard's sections, each at its own address under /app/ (the Worker serves app/index.html for them).
// A tiny history router: links stay real links (open in a new tab, copy the address), plain clicks navigate here.

import { READY, READY_LESSONS, type ReadyLesson } from '../../shared/lessons';
import { useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';

// The addresses are the same in both languages; the names are in the catalogues (i18n, `routes`).
const SECTIONS = {
  inicio: { path: '/app/' },
  lecciones: { path: '/app/lecciones' },
  palabras: { path: '/app/palabras' },
  progreso: { path: '/app/progreso' },
  conectar: { path: '/app/conectar' },
  ajustes: { path: '/app/ajustes' },
  /** The usage panel, for the administrator only (task 5.4). */
  uso: { path: '/app/uso' },
} as const;

export type Section = keyof typeof SECTIONS;
/** A section, or a lesson that can be opened, by its id (shared/lessons.ts). */
export type Route = Section | ReadyLesson;

export const ROUTES = {
  ...SECTIONS,
  ...Object.fromEntries(READY_LESSONS.map((id) => [id, { path: `/app/lecciones/${READY[id].slug}` }])),
} as Record<Route, { path: string }>;

function routeOf(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  for (const [route, { path }] of Object.entries(ROUTES) as [Route, { path: string }][]) {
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
  /** For a screen reader, when the visible words are the same as other links'. */
  label?: string;
}

export function Link({ to, search = '', className, children, current, label }: LinkProps) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab, new window…
    e.preventDefault();
    navigate(to, search);
  };
  return (
    <a href={ROUTES[to].path + search} className={className} onClick={onClick} aria-label={label} aria-current={current ? 'page' : undefined}>
      {children}
    </a>
  );
}
