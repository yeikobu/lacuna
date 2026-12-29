import { useEffect, useMemo, useState } from 'react';
import type { MeResponse, StatsResponse, UserSettings } from '../../shared/types';
import { useT } from '../i18n';
import { isLesson } from '../lessons';
import { Link, navigate, useRoute, type Section } from '../lib/router';
import { derive } from '../lib/stats';
import { Brand } from './Brand';
import { CopyPhrase } from './CopyPhrase';
import { Icon, type IconName } from './Icon';
import { LegalLinks } from './LegalLinks';
import { ThemeSwitch } from './ThemeSwitch';
import { TooltipProvider } from './Tooltip';
import { ConnectPage } from '../pages/ConnectPage';
import { HomePage } from '../pages/HomePage';
import { LessonPage } from '../pages/LessonPage';
import { LessonsPage } from '../pages/LessonsPage';
import { ProgressPage } from '../pages/ProgressPage';
import { SettingsPage } from '../pages/SettingsPage';
import { UsagePage } from '../pages/UsagePage';
import { WordList } from './WordList';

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
  me: MeResponse;
  stats: StatsResponse;
  onLogout: () => void;
  onUnauthorized: () => void;
  onSettingsSaved: (settings: UserSettings) => void;
  /** Words changed from the list: reload the totals and charts. */
  onDataChanged: () => void;
  /** The account was deleted (Ajustes). */
  onAccountDeleted: () => void;
}

/** The signed-in app: a sidebar (a tab bar on phones) and one section at a time, each at its own address. */
export function Dashboard({ me, stats, onLogout, onUnauthorized, onSettingsSaved, onDataChanged, onAccountDeleted }: Props) {
  const t = useT();
  const route = useRoute();
  const derived = useMemo(() => derive(stats), [stats]);
  // From the "no words yet" warning, the guide opens at the permission step.
  const [guideAtPermission, setGuideAtPermission] = useState(false);

  useEffect(() => {
    document.title = `${isLesson(route) ? t.lessons.list[route].title : t.routes[route]} · Lacuna`;
  }, [route, t]);

  const openPermissionHelp = () => {
    setGuideAtPermission(true);
    navigate('conectar');
  };

  /** The section whose item is marked: a lesson is part of Lecciones. */
  const section = isLesson(route) ? 'lecciones' : route;
  const due = stats.counts.due_now;
  const page = (() => {
    if (isLesson(route)) return <LessonPage key={route} route={route} me={me} onUnauthorized={onUnauthorized} />;
    switch (route) {
      case 'inicio':
        return <HomePage me={me} stats={stats} derived={derived} onUnauthorized={onUnauthorized} onPermissionHelp={openPermissionHelp} />;
      case 'lecciones':
        return <LessonsPage me={me} onUnauthorized={onUnauthorized} />;
      case 'palabras':
        return <WordList onUnauthorized={onUnauthorized} onChanged={onDataChanged} />;
      case 'progreso':
        return <ProgressPage stats={stats} derived={derived} />;
      case 'conectar':
        return <ConnectPage me={me} focusPermission={guideAtPermission} />;
      case 'uso':
        // Someone else at this address gets Inicio: the panel is the administrator's only.
        return me.admin ? (
          <UsagePage onUnauthorized={onUnauthorized} />
        ) : (
          <HomePage me={me} stats={stats} derived={derived} onUnauthorized={onUnauthorized} onPermissionHelp={openPermissionHelp} />
        );
      case 'ajustes':
        return (
          <SettingsPage
            me={me}
            words={stats.counts.total}
            onSaved={onSettingsSaved}
            onUnauthorized={onUnauthorized}
            onLogout={onLogout}
            onDeleted={onAccountDeleted}
          />
        );
    }
  })();

  return (
    <TooltipProvider>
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
              {[...ACCOUNT, ...(me.admin ? ADMIN : [])].map(([r, icon]) => (
                <NavItem key={r} route={r} icon={icon} current={route === r} />
              ))}
            </ul>
          </nav>

          {/* Practising is what the app is for: it stays in reach from every section but Inicio, which leads with it. */}
          {due > 0 && route !== 'inicio' && (
            <section className="side-practice" aria-label={t.shell.practiceToday}>
              <p className="side-practice-title">
                <span className="piece" aria-hidden="true" />
                {t.shell.due(due)}
              </p>
              <p className="side-practice-hint">{t.shell.practiceHint}</p>
              <CopyPhrase className="secondary" />
            </section>
          )}

          {/* Donations (task 6.3): in reach on every section, above the account. On phones it is in Ajustes. */}
          <a className="button-secondary side-support" href={t.shell.supportUrl}>
            <Icon name="coffee" size={16} />
            {t.shell.support}
          </a>

          <div className="side-account">
            <span className="side-email" title={me.email ?? undefined}>
              {me.email ?? t.common.admin}
            </span>
            <ThemeSwitch />
            <button type="button" className="side-logout" onClick={onLogout}>
              <Icon name="logout" size={18} />
              {t.common.logout}
            </button>
          </div>
        </aside>

        <header className="mobile-top">
          <Brand />
        </header>

        <main className="main" id="main">
          <div className="main-inner">
            {page}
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
    </TooltipProvider>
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
