import { useEffect, useMemo, useState } from 'react';
import type { MeResponse, StatsResponse, UserSettings } from '../../shared/types';
import { useT } from '../i18n';
import { isLesson } from '../lessons';
import { navigate, useRoute } from '../lib/router';
import { derive } from '../lib/stats';
import { Shell } from './Shell';
import { TooltipProvider } from './Tooltip';
import { ConnectPage } from '../pages/ConnectPage';
import { HomePage } from '../pages/HomePage';
import { LessonPage } from '../pages/LessonPage';
import { LessonsPage } from '../pages/LessonsPage';
import { ProgressPage } from '../pages/ProgressPage';
import { SettingsPage } from '../pages/SettingsPage';
import { UsagePage } from '../pages/UsagePage';
import { WordList } from './WordList';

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

/** The signed-in app: the shell and one section at a time, each at its own address. */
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

  const page = (() => {
    if (isLesson(route)) return <LessonPage key={route} route={route} me={me} onUnauthorized={onUnauthorized} />;
    switch (route) {
      case 'inicio':
        return <HomePage me={me} stats={stats} derived={derived} onUnauthorized={onUnauthorized} onPermissionHelp={openPermissionHelp} />;
      case 'lecciones':
        return <LessonsPage me={me} onUnauthorized={onUnauthorized} />;
      case 'palabras':
        return <WordList counts={stats.counts} onUnauthorized={onUnauthorized} onChanged={onDataChanged} />;
      case 'progreso':
        return <ProgressPage me={me} stats={stats} derived={derived} onUnauthorized={onUnauthorized} />;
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
      <Shell me={me} due={stats.counts.due_now} onLogout={onLogout}>
        {page}
      </Shell>
    </TooltipProvider>
  );
}
