import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { capitalize, fmtDay, plural } from '../lib/days';
import type { ActivityDay, Derived } from '../lib/stats';
import { useTooltip } from './Tooltip';

const WEEKDAYS = ['L', '', 'X', '', 'V', '', 'D'];
const fmtMonth = new Intl.DateTimeFormat('es', { month: 'short' });

/** The habit at a glance, on Inicio and Progreso: the streak and a year of practice days. */
export function ActivityCard({ derived }: { derived: Derived }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>Actividad</h2>
        <span className="muted small">
          {derived.streak > 0 ? `Racha: ${plural(derived.streak, 'día', 'días')}` : 'Sin racha ahora mismo'}
        </span>
      </div>
      <p className="sub">
        {derived.activeDays > 0
          ? `Has repasado ${plural(derived.activeDays, 'día', 'días')} en el último año.`
          : 'Aquí verás los días en que repasas con Claude.'}
      </p>
      <Activity weeks={derived.activity} activeDays={derived.activeDays} />
    </section>
  );
}

/** Reviews per day, a week per column (Monday on top), in four steps of the brand blue. It fills the card's
    width; on a narrow screen it scrolls sideways and starts at the most recent weeks. */
function Activity({ weeks, activeDays }: { weeks: ActivityDay[][]; activeDays: number }) {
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
    return i > 0 && first !== prev ? fmtMonth.format(week[0]!.day) : '';
  });
  return (
    <div
      className="activity"
      ref={scroller}
      role="img"
      aria-label={`Calendario de actividad: ${plural(activeDays, 'día', 'días')} con repasos en el último año.`}
    >
      <div className="activity-grid" style={{ '--weeks': weeks.length } as CSSProperties} aria-hidden="true">
        <span />
        {months.map((m, i) => (
          <span key={i} className="activity-month">
            {m}
          </span>
        ))}
        {WEEKDAYS.map((d, i) => (
          <span key={`d${i}`} className="activity-day" style={{ gridRow: i + 2, gridColumn: 1 }}>
            {d}
          </span>
        ))}
        {weeks.map((week, w) =>
          week.map(({ day, reviews }, d) => (
            <span
              key={day}
              className={`cell ${level(reviews)}`}
              style={{ gridRow: d + 2, gridColumn: w + 2 }}
              onMouseEnter={
                reviews < 0
                  ? undefined
                  : (e) =>
                      tooltip.show(e.currentTarget, [
                        { value: capitalize(fmtDay.format(day)) },
                        { value: reviews, label: reviews === 1 ? 'repaso' : 'repasos' },
                      ])
              }
              onMouseLeave={tooltip.hide}
            />
          )),
        )}
      </div>
      <div className="activity-key" aria-hidden="true">
        Menos
        {['l0', 'l1', 'l2', 'l3'].map((l) => (
          <span key={l} className={`cell ${l}`} />
        ))}
        Más
      </div>
    </div>
  );
}
