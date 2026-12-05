import type { StatsResponse } from '../../shared/types';
import { ActivityCard } from '../components/Activity';
import { ChartTable, ColumnChart, type Series } from '../components/ColumnChart';
import { PageHead } from '../components/PageHead';
import { StatusBar } from '../components/StatusBar';
import { useT } from '../i18n';
import type { Derived } from '../lib/stats';

/** Progreso: the habit (activity calendar), where the words stand, and the charts. */
export function ProgressPage({ stats, derived }: { stats: StatsResponse; derived: Derived }) {
  const t = useT();
  const reviewSeries: Series[] = [
    { key: 'ok', label: t.progress.right, className: 's-ok' },
    { key: 'fail', label: t.progress.wrong, className: 's-fail' },
  ];
  const upcomingSeries: Series[] = [{ key: 'due', label: t.progress.words, className: 's-ok' }];
  return (
    <>
      <PageHead title={t.routes.progreso} />

      <ActivityCard derived={derived} />

      <section className="card">
        <h2>{t.progress.standing}</h2>
        <StatusBar counts={stats.counts} />
      </section>

      <div className="grid2">
        <section className="card">
          <h2>{t.progress.perDay}</h2>
          <p className="sub">{t.progress.last30}</p>
          <ul className="legend" aria-hidden="true">
            {reviewSeries.map((s) => (
              <li key={s.key}>
                <span className={`swatch ${s.className}`} />
                {s.label}
              </li>
            ))}
          </ul>
          <div className="chart">
            <ColumnChart columns={derived.reviewDays} series={reviewSeries} labelEvery={-7} ariaLabel={t.progress.perDayLabel} />
          </div>
          <ChartTable columns={[...derived.reviewDays].reverse()} series={reviewSeries} />
        </section>
        <section className="card">
          <h2>{t.progress.upcoming}</h2>
          <p className="sub">{t.progress.upcomingSub}</p>
          <div className="chart">
            <ColumnChart
              columns={derived.upcomingDays}
              series={upcomingSeries}
              labelEvery={3}
              unit={t.progress.wordUnit}
              ariaLabel={t.progress.upcomingLabel}
            />
          </div>
          <ChartTable columns={derived.upcomingDays} series={upcomingSeries} firstLabel={t.progress.todayOverdue} />
        </section>
      </div>

      {stats.hardest.length > 0 && (
        <section className="card">
          <h2>{t.progress.hardest}</h2>
          <ol className="hardest">
            {stats.hardest.map((h) => (
              <li key={h.term}>
                <span>{h.term}</span>
                <span className="muted">{t.words.lapses(h.forgotten)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
