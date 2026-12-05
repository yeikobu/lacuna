import type { StatsResponse } from '../../shared/types';
import { ChartTable, ColumnChart, type Series } from '../components/ColumnChart';
import { PageHead } from '../components/PageHead';
import { StatusBar } from '../components/StatusBar';
import { ActivityCard } from '../components/Activity';
import { plural } from '../lib/days';
import type { Derived } from '../lib/stats';

const REVIEW_SERIES: Series[] = [
  { key: 'ok', label: 'Acertadas', className: 's-ok' },
  { key: 'fail', label: 'Falladas', className: 's-fail' },
];
const UPCOMING_SERIES: Series[] = [{ key: 'due', label: 'Palabras', className: 's-ok' }];

/** Progreso: the habit (activity calendar), where the words stand, and the charts. */
export function ProgressPage({ stats, derived }: { stats: StatsResponse; derived: Derived }) {
  return (
    <>
      <PageHead title="Progreso" />

      <ActivityCard derived={derived} />

      <section className="card">
        <h2>En qué punto están</h2>
        <StatusBar counts={stats.counts} />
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
    </>
  );
}
