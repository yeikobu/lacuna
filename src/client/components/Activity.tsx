import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { useT } from '../i18n';
import { capitalize } from '../lib/days';
import type { ActivityDay, Derived } from '../lib/stats';
import { useTooltip } from './Tooltip';

/** The habit at a glance (Progreso): the streak and the practice days since the first, up to a year. */
export function ActivityCard({ derived }: { derived: Derived }) {
  const t = useT();
  return (
    <section className="card">
      <h2>{derived.streak > 0 ? t.activity.streak(derived.streak) : t.activity.title}</h2>
      <p className="sub">{derived.activeDays > 0 ? t.activity.activeDays(derived.activeDays) : t.activity.empty}</p>
      <Activity weeks={derived.activity} activeDays={derived.activeDays} />
    </section>
  );
}

/** Words reviewed and lessons practised per day, a week per column (Monday on top), in four steps of the brand blue. It fills the card's
    width; on a narrow screen it scrolls sideways and starts at the most recent weeks. */
function Activity({ weeks, activeDays }: { weeks: ActivityDay[][]; activeDays: number }) {
  const t = useT();
  const tooltip = useTooltip();
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);
  const level = (n: number) => (n < 0 ? 'future' : n === 0 ? 'l0' : n <= 3 ? 'l1' : n <= 9 ? 'l2' : 'l3');
  const months = weeks.map((week, i) => {
    const first = new Date(week[0]!.day).getMonth();
    const prev = i > 0 ? new Date(weeks[i - 1]![0]!.day).getMonth() : first;
    return i > 0 && first !== prev ? t.fmt.month.format(week[0]!.day) : '';
  });
  return (
    <div
      className="activity"
      ref={scroller}
      role="img"
      aria-label={t.activity.label(activeDays)}
    >
      <div className="activity-grid" style={{ '--weeks': weeks.length } as CSSProperties} aria-hidden="true">
        <span />
        {months.map((m, i) => (
          <span key={i} className="activity-month">
            {m}
          </span>
        ))}
        {t.activity.weekdays.map((d, i) => (
          <span key={`d${i}`} className="activity-day" style={{ gridRow: i + 2, gridColumn: 1 }}>
            {d}
          </span>
        ))}
        {weeks.map((week, w) =>
          week.map(({ day, reviews, lessons }, d) => (
            <span
              key={day}
              className={`cell ${level(reviews + lessons)}`}
              style={{ gridRow: d + 2, gridColumn: w + 2 }}
              onMouseEnter={
                reviews < 0
                  ? undefined
                  : (e) =>
                      tooltip.show(e.currentTarget, [
                        { value: capitalize(t.fmt.day.format(day)) },
                        { value: reviews, label: t.activity.reviewUnit[reviews === 1 ? 0 : 1] },
                        ...(lessons > 0 ? [{ value: lessons, label: t.activity.lessonUnit[lessons === 1 ? 0 : 1] }] : []),
                      ])
              }
              onMouseLeave={tooltip.hide}
            />
          )),
        )}
      </div>
      <div className="activity-key" aria-hidden="true">
        {t.activity.less}
        {['l0', 'l1', 'l2', 'l3'].map((l) => (
          <span key={l} className={`cell ${l}`} />
        ))}
        {t.activity.more}
      </div>
    </div>
  );
}
