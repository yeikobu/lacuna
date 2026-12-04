import type { StatsResponse } from '../../shared/types';
import { useTooltip } from './Tooltip';

const STAGES = [
  ['new', 'Nuevas'],
  ['learning', 'Aprendiendo'],
  ['review', 'Consolidadas'],
] as const;

/** Tall segmented bar: one whole (active words) split by stage, ordinal blue ramp. */
export function StatusBar({ counts }: { counts: StatsResponse['counts'] }) {
  const tooltip = useTooltip();
  const active = counts.new + counts.learning + counts.review;
  if (!active) {
    return <p className="empty">Aún no hay palabras. Aparecerán aquí cuando Claude las guarde durante tus conversaciones.</p>;
  }
  const parts = STAGES.map(([key, label]) => ({ key, label, n: counts[key], share: Math.round((100 * counts[key]) / active) })).filter(
    (p) => p.n > 0,
  );
  return (
    <>
      <div className="segbar" role="img" aria-label={parts.map((p) => `${p.label}: ${p.n}`).join(', ')}>
        {parts.map((p) => {
          const rows = [{ value: `${p.n} (${p.share}%)`, label: p.label }];
          return (
            <div
              key={p.key}
              className={`seg seg-${p.key}`}
              style={{ flexGrow: p.n }}
              tabIndex={0}
              onPointerEnter={(e) => tooltip.show(e.currentTarget, rows)}
              onPointerLeave={tooltip.hide}
              onFocus={(e) => tooltip.show(e.currentTarget, rows)}
              onBlur={tooltip.hide}
            >
              {p.share >= 12 && <span className="seg-text">{p.share}%</span>}
            </div>
          );
        })}
      </div>
      <ul className="legend">
        {parts.map((p) => (
          <li key={p.key}>
            <span className={`swatch seg-${p.key}`} />
            {p.label} <strong>{p.n}</strong>
          </li>
        ))}
        {counts.suspended > 0 && (
          <li className="muted">
            Pausadas <strong>{counts.suspended}</strong>
          </li>
        )}
      </ul>
    </>
  );
}
