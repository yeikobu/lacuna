import { useEffect, useMemo, useState } from 'react';
import type { MeResponse, StatsResponse, UserSettings } from '../../shared/types';
import { plural } from '../lib/days';
import { Link, navigate, ROUTES, useRoute, type Route } from '../lib/router';
import { derive } from '../lib/stats';
import { Brand } from './Brand';
import { CopyPhrase } from './CopyPhrase';
import { Icon, type IconName } from './Icon';
import { ThemeSwitch } from './ThemeSwitch';
import { TooltipProvider } from './Tooltip';
import { ConnectPage } from '../pages/ConnectPage';
import { HomePage } from '../pages/HomePage';
import { ProgressPage } from '../pages/ProgressPage';
import { SettingsPage } from '../pages/SettingsPage';
import { WordList } from './WordList';

const LEARN: [Route, IconName][] = [
  ['inicio', 'home'],
  ['palabras', 'words'],
  ['progreso', 'progress'],
];
const ACCOUNT: [Route, IconName][] = [
  ['conectar', 'connect'],
  ['ajustes', 'settings'],
];
/** The phone's tab bar: four places a thumb reaches. Conectar Claude lives in Ajustes (and on Inicio until done). */
const TABS: [Route, IconName][] = [...LEARN, ['ajustes', 'settings']];

interface Props {
  me: MeResponse;
  stats: StatsResponse;
  onLogout: () => void;
  onUnauthorized: () => void;
  onSettingsSaved: (settings: UserSettings) => void;
  /** Words changed from the list: reload the totals and charts. */
  onDataChanged: () => void;
}

/** The signed-in app: a sidebar (a tab bar on phones) and one section at a time, each at its own address. */
export function Dashboard({ me, stats, onLogout, onUnauthorized, onSettingsSaved, onDataChanged }: Props) {
  const route = useRoute();
  const derived = useMemo(() => derive(stats), [stats]);
  // From the "no words yet" warning, the guide opens at the permission step.
  const [guideAtPermission, setGuideAtPermission] = useState(false);

  useEffect(() => {
    document.title = `${ROUTES[route].title} · Lacuna`;
  }, [route]);

  const openPermissionHelp = () => {
    setGuideAtPermission(true);
    navigate('conectar');
  };

  const due = stats.counts.due_now;
  const page = (() => {
    switch (route) {
      case 'inicio':
        return <HomePage me={me} stats={stats} derived={derived} onUnauthorized={onUnauthorized} onPermissionHelp={openPermissionHelp} />;
      case 'palabras':
        return <WordList onUnauthorized={onUnauthorized} onChanged={onDataChanged} />;
      case 'progreso':
        return <ProgressPage stats={stats} derived={derived} />;
      case 'conectar':
        return <ConnectPage me={me} focusPermission={guideAtPermission} />;
      case 'ajustes':
        return <SettingsPage me={me} onSaved={onSettingsSaved} onUnauthorized={onUnauthorized} onLogout={onLogout} />;
    }
  })();

  return (
    <TooltipProvider>
      <a className="skip" href="#main">
        Saltar al contenido
      </a>
      <div className="shell">
        <aside className="sidebar">
          <Brand />
          <nav aria-label="Secciones">
            <ul className="nav">
              {LEARN.map(([r, icon]) => (
                <NavItem key={r} route={r} icon={icon} current={route === r} />
              ))}
            </ul>
            <div className="nav-sep" role="presentation" />
            <ul className="nav">
              {ACCOUNT.map(([r, icon]) => (
                <NavItem key={r} route={r} icon={icon} current={route === r} />
              ))}
            </ul>
          </nav>

          {/* Practising is what the app is for: it stays in reach from every section but Inicio, which leads with it. */}
          {due > 0 && route !== 'inicio' && (
            <section className="side-practice" aria-label="Práctica de hoy">
              <p className="side-practice-title">
                <span className="piece" aria-hidden="true" />
                {plural(due, 'palabra', 'palabras')} para repasar
              </p>
              <p className="side-practice-hint">Abre Claude y pídele practicar.</p>
              <CopyPhrase className="secondary" />
            </section>
          )}

          <div className="side-account">
            <span className="side-email" title={me.email ?? undefined}>
              {me.email ?? 'Administrador'}
            </span>
            <ThemeSwitch />
            <button type="button" className="side-logout" onClick={onLogout}>
              <Icon name="logout" size={18} />
              Cerrar sesión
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
              Lacuna es software libre (AGPL-3.0) · <a href="https://github.com/yeikobu/lacuna">Código fuente</a> · Hecho con
              cariño por <a href="https://yeikobu.dev">Yeikobu</a>
            </footer>
          </div>
        </main>

        <nav className="tabbar" aria-label="Secciones">
          {TABS.map(([r, icon]) => (
            <Link key={r} to={r} current={route === r || (r === 'ajustes' && route === 'conectar')}>
              <Icon name={icon} size={22} />
              <span>{ROUTES[r].title}</span>
            </Link>
          ))}
        </nav>
      </div>
    </TooltipProvider>
  );
}

function NavItem({ route, icon, current }: { route: Route; icon: IconName; current: boolean }) {
  return (
    <li>
      <Link to={route} current={current}>
        <Icon name={icon} />
        {ROUTES[route].title}
      </Link>
    </li>
  );
}
