import { useMemo, useState } from 'react';
import type { MeResponse, StatsResponse, UserSettings } from '../../shared/types';
import { addDays, DAY, plural, startOfDay } from '../lib/days';
import { ChartTable, ColumnChart, type Column, type Series } from './ColumnChart';
import { Brand } from './Brand';
import { ConnectGuide } from './ConnectGuide';
import { Modal } from './Modal';
import { StatusBar } from './StatusBar';
import { TooltipProvider } from './Tooltip';
import { SettingsForm } from './SettingsForm';
import { WordList } from './WordList';

const REVIEW_SERIES: Series[] = [
  { key: 'ok', label: 'Acertadas', className: 's-ok' },
  { key: 'fail', label: 'Falladas', className: 's-fail' },
];
const UPCOMING_SERIES: Series[] = [{ key: 'due', label: 'Palabras', className: 's-ok' }];

interface Props {
  me: MeResponse;
  stats: StatsResponse;
  onLogout: () => void;
  onUnauthorized: () => void;
  onSettingsSaved: (settings: UserSettings) => void;
  /** Words changed from the list: reload the totals and charts. */
  onDataChanged: () => void;
}

export function Dashboard({ me, stats, onLogout, onUnauthorized, onSettingsSaved, onDataChanged }: Props) {
  const derived = useMemo(() => derive(stats), [stats]);
  const { counts } = stats;
  // Settings and the connection guide open as windows over the page.
  // Someone who hasn't connected Claude and has no words yet gets the guide open: it is their next step.
  const [panel, setPanel] = useState<'settings' | 'guide' | null>(
    !me.claude.connected && counts.total === 0 ? 'guide' : null,
  );
  const [guideAtPermission, setGuideAtPermission] = useState(false);
  const openGuide = (atPermission: boolean) => {
    setGuideAtPermission(atPermission);
    setPanel('guide');
  };
  // Connected but nothing saved: most likely the permission was never approved (it can't be by voice).
  const savesBlocked = me.claude.connected && counts.total === 0;

  return (
    <TooltipProvider>
      <div className="page">
        <header className="top">
          <h1>
            <Brand />
          </h1>
          <div className="account">
            <span className="muted">{me.email ?? 'Administrador'}</span>
            <button className="link" onClick={() => openGuide(false)} aria-haspopup="dialog">
              Conectar Claude
            </button>
            <button className="link" onClick={() => setPanel('settings')} aria-haspopup="dialog">
              Ajustes
            </button>
            <button className="link" onClick={onLogout}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <Modal open={panel === 'settings'} title="Ajustes" onClose={() => setPanel(null)}>
          <SettingsForm
            initial={me.settings}
            submitLabel="Guardar"
            onSaved={(settings) => {
              onSettingsSaved(settings);
              setPanel(null);
            }}
            onCancel={() => setPanel(null)}
            onUnauthorized={onUnauthorized}
          />
        </Modal>

        <Modal open={panel === 'guide'} title="Conecta Lacuna a Claude" onClose={() => setPanel(null)}>
          <ConnectGuide me={me} focusPermission={guideAtPermission} />
        </Modal>

        {savesBlocked && (
          <section className="card alert" role="status">
            <div>
              <h2>Claude está conectado, pero aún no ha guardado ninguna palabra</h2>
              <p>
                Si se lo pediste y no aparece nada, lo más probable son los permisos: en modo voz hay que aprobarlos tocando el
                aviso en la pantalla, o dejar Lacuna en «Always allow».
              </p>
            </div>
            <button onClick={() => openGuide(true)}>Ver cómo dar el permiso</button>
          </section>
        )}

        <section className="hero" aria-label="Resumen">
          <div className="hero-figure">
            <span className="hero-value">{counts.total.toLocaleString('es')}</span>
            <span className="hero-label">palabras y expresiones guardadas</span>
          </div>
          <div className="tiles">
            <Tile label="Para repasar ahora" value={counts.due_now} />
            <Tile label="Repasos hoy" value={derived.today} />
            <Tile label="Acierto (30 días)" value={derived.rate === null ? '–' : `${derived.rate} %`} />
            <Tile label="Racha" value={plural(derived.streak, 'día', 'días')} />
          </div>
        </section>

        <section className="card">
          <h2>En qué punto están</h2>
          <StatusBar counts={counts} />
        </section>

        <div className="grid2">
          <section className="card">
            <h2>Repasos por día</h2>
            <p className="sub">Últimos 30 días</p>
            <ul className="legend" aria-hidden="true">
              {REVIEW_SERIES.map((s) => (
                <li key={s.key}>
                  <span className={`swatch ${s.className}`} />
                  {s.label}
                </li>
              ))}
            </ul>
            <div className="chart">
              <ColumnChart columns={derived.reviewDays} series={REVIEW_SERIES} labelEvery={-7} ariaLabel="Repasos por día, últimos 30 días" />
            </div>
            <ChartTable columns={[...derived.reviewDays].reverse()} series={REVIEW_SERIES} />
          </section>
          <section className="card">
            <h2>Próximos repasos</h2>
            <p className="sub">Palabras que tocan cada día, 14 días</p>
            <div className="chart">
              <ColumnChart
                columns={derived.upcomingDays}
                series={UPCOMING_SERIES}
                labelEvery={3}
                unit={['palabra', 'palabras']}
                ariaLabel="Palabras que tocan cada uno de los próximos 14 días"
              />
            </div>
            <ChartTable columns={derived.upcomingDays} series={UPCOMING_SERIES} firstLabel="Hoy (incluye atrasadas)" />
          </section>
        </div>

        {stats.hardest.length > 0 && (
          <section className="card">
            <h2>Las que más se te resisten</h2>
            <ol className="hardest">
              {stats.hardest.map((h) => (
                <li key={h.term}>
                  <span>{h.term}</span>
                  <span className="muted">{plural(h.forgotten, 'fallo', 'fallos')}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <WordList onUnauthorized={onUnauthorized} onChanged={onDataChanged} />

        <footer className="foot">
          Lacuna es software libre (AGPL-3.0) · <a href="https://github.com/yeikobu/lacuna">Código fuente</a> · Hecho con
          cariño por <a href="https://yeikobu.dev">Yeikobu</a>
        </footer>
      </div>
    </TooltipProvider>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
    </div>
  );
}

/** Buckets timestamps into the viewer's local days. */
function derive({ now, reviews, upcoming }: StatsResponse) {
  const today = startOfDay(now);
  const byDay = new Map<number, [ok: number, fail: number]>();
  for (const { t, r } of reviews) {
    const k = startOfDay(t);
    const e = byDay.get(k) ?? [0, 0];
    e[r > 1 ? 0 : 1]++;
    byDay.set(k, e);
  }

  const todayCounts = byDay.get(today);
  const recent = reviews.filter((x) => x.t >= now - 30 * DAY);
  const rate = recent.length ? Math.round((100 * recent.filter((x) => x.r > 1).length) / recent.length) : null;

  // Consecutive days with reviews, ending today (or yesterday if nothing yet today).
  let streak = 0;
  for (let d = byDay.has(today) ? today : addDays(today, -1); byDay.has(d); d = addDays(d, -1)) streak++;

  const reviewDays: Column[] = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(today, i - 29);
    return { day, values: [...(byDay.get(day) ?? [0, 0])] };
  });

  const upcomingDays: Column[] = Array.from({ length: 14 }, (_, i) => ({ day: addDays(today, i), values: [0] }));
  for (const t of upcoming) {
    const idx = Math.max(0, Math.round((startOfDay(t) - today) / DAY)); // overdue counts as today
    if (idx < 14) upcomingDays[idx]!.values[0]!++;
  }

  return { today: todayCounts ? todayCounts[0] + todayCounts[1] : 0, rate, streak, reviewDays, upcomingDays };
}
