import type { ReactNode } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { isLesson } from '../lessons';
import { Link, useRoute, type Section } from '../lib/router';
import { Brand } from './Brand';
import { Icon, type IconName } from './Icon';
import { LegalLinks } from './LegalLinks';
import { PageHead } from './PageHead';
import { PracticeWords } from './PracticeWords';
import { CardSkeleton, RowsSkeleton } from './Skeleton';
import { ThemeSwitch } from './ThemeSwitch';

const LEARN: [Section, IconName][] = [
  ['inicio', 'home'],
  ['lecciones', 'lessons'],
  ['palabras', 'words'],
  ['progreso', 'progress'],
];
const ACCOUNT: [Section, IconName][] = [
  ['conectar', 'connect'],
  ['ajustes', 'settings'],
];
/** Only the administrator sees it (task 5.4). */
const ADMIN: [Section, IconName][] = [['uso', 'usage']];
/** The phone's tab bar: five places a thumb reaches. Conectar Claude lives in Ajustes (and on Inicio until done). */
const TABS: [Section, IconName][] = [...LEARN, ['ajustes', 'settings']];

interface Props {
  /** null while who is signed in is still loading: the shell is there, what depends on them is not yet. */
  me: MeResponse | null;
  due?: number;
  onLogout?: () => void;
  children: ReactNode;
}

/** What surrounds every section: a sidebar on wide screens, a tab bar at the bottom on phones. */
export function Shell({ me, due = 0, onLogout, children }: Props) {
  const t = useT();
  const route = useRoute();
  /** The section whose item is marked: a lesson is part of Lecciones. */
  const section = isLesson(route) ? 'lecciones' : route;
  return (
    <>
      <a className="skip" href="#main">
        {t.shell.skip}
      </a>
      <div className="shell">
        <aside className="sidebar">
          <Brand />
          <nav aria-label={t.shell.sections}>
            <ul className="nav">
              {LEARN.map(([r, icon]) => (
                <NavItem key={r} route={r} icon={icon} current={section === r} />
              ))}
            </ul>
            <div className="nav-sep" role="presentation" />
            <ul className="nav">
              {[...ACCOUNT, ...(me?.admin ? ADMIN : [])].map(([r, icon]) => (
                <NavItem key={r} route={r} icon={icon} current={route === r} />
              ))}
            </ul>
          </nav>

          {/* Practising is what the app is for: it stays in reach from every section but Inicio, which leads with it. */}
          {me && due > 0 && route !== 'inicio' && (
            <section className="side-practice" aria-label={t.shell.practiceToday}>
              <p className="side-practice-title">
                <span className="piece" aria-hidden="true" />
                {t.shell.due(due)}
              </p>
              <PracticeWords me={me} className="secondary" />
            </section>
          )}

          {/* Donations (task 6.3): in reach on every section, above the account. On phones it is in Ajustes. */}
          <a className="button-secondary side-support" href={t.shell.supportUrl}>
            <Icon name="coffee" size={16} />
            {t.shell.support}
          </a>

          <div className="side-account">
            <span className="side-email" title={me?.email ?? undefined}>
              {me ? (me.email ?? t.common.admin) : ' '}
            </span>
            <ThemeSwitch />
            <button type="button" className="side-logout" onClick={onLogout} disabled={!me}>
              <Icon name="logout" size={18} />
              {t.common.logout}
            </button>
          </div>
        </aside>

        <header className="mobile-top">
          <Brand />
        </header>

        <main className="main" id="main" aria-busy={!me}>
          <div className="main-inner">
            {children}
            <footer className="foot">
              <p>
                {t.shell.footer(
                  <a href="https://github.com/yeikobu/lacuna">{t.shell.sourceCode}</a>,
                  <a href="https://yeikobu.dev">Yeikobu</a>,
                )}
              </p>
              <p>
                <LegalLinks />
              </p>
            </footer>
          </div>
        </main>

        <nav className="tabbar" aria-label={t.shell.sections}>
          {TABS.map(([r, icon]) => (
            <Link key={r} to={r} current={section === r || (r === 'ajustes' && (route === 'conectar' || route === 'uso'))}>
              <Icon name={icon} size={22} />
              <span>{t.routes[r]}</span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

/** The shell with the shape of the section on screen, until the account and its figures arrive. */
export function LoadingShell() {
  const t = useT();
  const route = useRoute();
  return (
    <Shell me={null}>
      <PageHead title={isLesson(route) ? t.lessons.list[route].title : t.routes[route]} />
      {route === 'palabras' ? (
        <RowsSkeleton />
      ) : (
        <>
          <CardSkeleton lines={2} button />
          <CardSkeleton lines={3} />
          <CardSkeleton lines={3} />
        </>
      )}
    </Shell>
  );
}

function NavItem({ route, icon, current }: { route: Section; icon: IconName; current: boolean }) {
  const t = useT();
  return (
    <li>
      <Link to={route} current={current}>
        <Icon name={icon} />
        {t.routes[route]}
      </Link>
    </li>
  );
}
