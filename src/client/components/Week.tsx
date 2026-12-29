import type { StatsResponse } from '../../shared/types';
import { useT } from '../i18n';
import { Link } from '../lib/router';
import type { Derived } from '../lib/stats';

/** The habit on Inicio: the streak, the last seven days, and the totals in a line. The rest is in Progreso. */
export function Week({ counts, derived }: { counts: StatsResponse['counts']; derived: Derived }) {
  const t = useT();
  const done = derived.week.filter((d) => d.reviews + d.lessons > 0).length;
  return (
    <section className="card week" aria-labelledby="week-title">
      <div className="card-head">
        <h2 id="week-title">{derived.streak > 0 ? t.activity.streak(derived.streak) : t.activity.noStreak}</h2>
        <Link to="progreso" className="text-link">
          {t.activity.seeProgress}
        </Link>
      </div>
      <p className="sub">{derived.today.reviews + derived.today.lessons > 0
          ? t.activity.today(derived.today.reviews, derived.today.lessons)
          : t.activity.notToday}</p>
      <div className="week-days" role="img" aria-label={t.activity.weekLabel(done)}>
        {derived.week.map(({ day, reviews, lessons }, i) => (
          <span key={day} aria-hidden="true">
            {t.activity.days[new Date(day).getDay()]}
            <i className={reviews + lessons > 0 ? 'done' : i === derived.week.length - 1 ? 'today' : undefined} />
          </span>
        ))}
      </div>
      <p className="week-totals">
        {t.activity.totals(counts.total, counts.review)}
        {derived.rate !== null && ` · ${t.activity.rate(t.percent(derived.rate))}`}
      </p>
    </section>
  );
}
