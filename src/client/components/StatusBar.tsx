import type { StatsResponse } from '../../shared/types';
import { useT } from '../i18n';
import { useTooltip } from './Tooltip';

const STAGES = ['new', 'learning', 'review'] as const;

/** Tall segmented bar: one whole (active words) split by stage, ordinal blue ramp. */
export function StatusBar({ counts }: { counts: StatsResponse['counts'] }) {
  const t = useT();
  const tooltip = useTooltip();
  const active = counts.new + counts.learning + counts.review;
  if (!active) {
    return <p className="empty">{t.progress.noWords}</p>;
  }
  const parts = STAGES.map((key) => ({
    key,
    label: t.progress.stages[key],
    n: counts[key],
    share: Math.round((100 * counts[key]) / active),
  })).filter((p) => p.n > 0);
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
            {t.progress.paused} <strong>{counts.suspended}</strong>
          </li>
        )}
      </ul>
    </>
  );
}
