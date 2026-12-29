import { LESSON_LEVELS, ROADMAP } from '../../shared/lessons';
import type { MeResponse, StatsResponse } from '../../shared/types';
import { ActivityCard } from '../components/Activity';
import { ChartTable, ColumnChart, type Series } from '../components/ColumnChart';
import { stateOf } from '../components/LessonStatus';
import { PageHead } from '../components/PageHead';
import { PracticeWords } from '../components/PracticeWords';
import { StatusBar } from '../components/StatusBar';
import { useT } from '../i18n';
import { useLessons } from '../lib/lessons';
import { Link } from '../lib/router';
import { practiseThese, type Derived } from '../lib/stats';

interface Props {
  me: MeResponse;
  stats: StatsResponse;
  derived: Derived;
  onUnauthorized: () => void;
}

const LESSONS_TOTAL = LESSON_LEVELS.reduce((sum, level) => sum + ROADMAP[level].length, 0);

/** Progreso: what to work on first, then how it is going. Each card's heading is its conclusion; the chart, the proof. */
export function ProgressPage({ me, stats, derived, onUnauthorized }: Props) {
  const t = useT();
  const { progress } = useLessons(true, onUnauthorized);
  const { counts, hardest } = stats;
  const reviewSeries: Series[] = [
    { key: 'ok', label: t.progress.right, className: 's-ok' },
    { key: 'fail', label: t.progress.wrong, className: 's-fail' },
  ];
  const upcomingSeries: Series[] = [{ key: 'due', label: t.progress.words, className: 's-ok' }];
  const active = counts.new + counts.learning + counts.review;
  const soon = derived.upcomingDays.slice(0, 7).reduce((sum, d) => sum + d.values[0]!, 0);
  const lessonsPassed = Object.values(progress ?? {}).filter((l) => l.status === 'passed').length;
  // A young calendar is narrow enough to share the row.
  const paired = derived.activity.length <= 18;

  const activity = <ActivityCard derived={derived} />;
  const standing = (
    <section className="card">
      <h2>{counts.review > 0 ? t.progress.standingIs(counts.review, active) : t.progress.standing}</h2>
      <StatusBar counts={counts} />
    </section>
  );
  const lessons = progress && (
    <section className="card">
      <div className="card-head">
        <h2>{t.progress.lessonsPassed(lessonsPassed, LESSONS_TOTAL)}</h2>
        <Link to="lecciones" className="text-link">
          {t.progress.seeLessons}
        </Link>
      </div>
      <div className="path" aria-hidden="true">
        {LESSON_LEVELS.map((level) => (
          <div key={level} style={{ flexGrow: ROADMAP[level].length }}>
            <div className="path-bar">
              {ROADMAP[level].map((id) => (
                <span key={id} className={`lesson-${stateOf(id, progress)}`} />
              ))}
            </div>
            {level}
          </div>
        ))}
      </div>
    </section>
  );
  return (
    <>
      <PageHead title={t.routes.progreso} />

      {hardest.length > 0 && (
        <section className="card hardest">
          <div>
            <h2>{hardest[0]!.forgotten > 1 ? t.progress.hardestIs(hardest[0]!.term) : t.progress.hardest}</h2>
            <ul>
              {hardest.map((h) => (
                <li key={h.term}>
                  {h.term} <span>{t.words.lapses(h.forgotten)}</span>
                </li>
              ))}
            </ul>
          </div>
          <PracticeWords me={me} phrase={practiseThese(hardest.map((h) => h.term))} label={t.progress.practiseThese} />
        </section>
      )}

      {paired ? (
        <div className="grid2">
          {activity}
          <div className="stack">
            {standing}
            {lessons}
          </div>
        </div>
      ) : (
        <>
          {activity}
          {standing}
          {lessons}
        </>
      )}

      <div className="grid2">
        <section className="card">
          <h2>{derived.rate !== null ? t.progress.rateIs(t.percent(derived.rate)) : t.progress.perDay}</h2>
          <p className="sub">
            {t.progress.perDay} · {t.progress.last30}
          </p>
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
          <h2>{soon > 0 ? t.progress.soonIs(soon) : t.progress.upcoming}</h2>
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
    </>
  );
}
