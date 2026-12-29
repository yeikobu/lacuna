import { useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import { capitalize } from '../lib/days';
import { useTooltip, type TipRow } from './Tooltip';

export interface Series {
  key: string;
  label: string;
  /** CSS class that colours the marks (s-ok, s-fail). */
  className: string;
}

export interface Column {
  day: number;
  values: number[];
}

interface Props {
  columns: Column[];
  series: Series[];
  /** Label every Nth day; positive counts from the first day, negative from the last. */
  labelEvery: number;
  ariaLabel: string;
  unit?: [one: string, many: string];
}

const H = 200;
/** Narrower than this, day labels would touch: every other one stays. */
const NARROW = 400;
const PAD = { left: 28, right: 4, top: 8, bottom: 22 };

/** Counts: the top tick and the midline must both be whole numbers. */
function niceMax(m: number): number {
  if (m <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(m));
  for (const s of [1, 2, 4, 5, 6, 8, 10]) if (s * p >= m && (s * p) % 2 === 0) return s * p;
  return 20 * p;
}

/**
 * Stacked columns, one per day. Bars cap at 24px, 4px rounded top on the topmost segment only,
 * square at the baseline, 2px surface gap between stacked segments. Each day's full-height band is
 * its hover/focus target. Drawn at the width it has on screen, so its text keeps its size on a phone.
 */
export function ColumnChart({ columns, series, labelEvery, ariaLabel, unit }: Props) {
  const t = useT();
  const tooltip = useTooltip();
  const svg = useRef<SVGSVGElement>(null);
  const [W, setW] = useState(560);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const measure = () => setW((w) => Math.round(el.clientWidth) || w);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  const every = Math.abs(labelEvery) * (W < NARROW ? 2 : 1);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const max = niceMax(Math.max(1, ...columns.map((c) => c.values.reduce((a, b) => a + b, 0))));
  const band = plotW / columns.length;
  const barW = Math.min(24, band * 0.62);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;

  const rowsFor = (c: Column): TipRow[] => [
    { value: capitalize(t.fmt.day.format(c.day)) },
    ...series.map((s, i) => {
      const v = c.values[i] ?? 0;
      return {
        value: v,
        label: unit ? (v === 1 ? unit[0] : unit[1]) : s.label.toLowerCase(),
        series: series.length > 1 ? s.className : undefined,
      };
    }),
  ];

  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} height={H} className="cols" role="group" aria-label={ariaLabel}>
      {[0, max / 2, max].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className={v === 0 ? 'axis' : 'grid'} />
          <text x={PAD.left - 6} y={y(v) + 4} className="tick" textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {columns.map((c, i) => {
        const x = PAD.left + i * band + (band - barW) / 2;
        const fromAnchor = labelEvery > 0 ? i : columns.length - 1 - i;
        const parts = c.values.map((v, s) => ({ v, s })).filter((p) => p.v > 0);
        let base = PAD.top + plotH;
        const rows = rowsFor(c);
        const label = rows.map((r) => `${r.value}${r.label ? ` ${r.label}` : ''}`).join(', ');
        return (
          <g key={c.day}>
            <rect
              className="hit"
              x={PAD.left + i * band}
              y={PAD.top}
              width={band}
              height={plotH}
              tabIndex={0}
              aria-label={label}
              onPointerEnter={(e) => tooltip.show(e.currentTarget, rows)}
              onPointerLeave={tooltip.hide}
              onFocus={(e) => tooltip.show(e.currentTarget, rows)}
              onBlur={tooltip.hide}
            />
            {parts.map(({ v, s }, j) => {
              const h = (v / max) * plotH;
              const gap = j > 0 ? 2 : 0;
              const top = base - h;
              const hh = Math.max(0, h - gap);
              const r = j === parts.length - 1 ? Math.min(4, hh, barW / 2) : 0;
              const d = r
                ? `M${x},${top + r} a${r},${r} 0 0 1 ${r},${-r} h${barW - 2 * r} a${r},${r} 0 0 1 ${r},${r} V${base - gap} H${x} Z`
                : `M${x},${top} h${barW} V${base - gap} H${x} Z`;
              base = top;
              return <path key={s} d={d} className={`bar ${series[s]!.className}`} />;
            })}
            {fromAnchor % every === 0 && (
              <text x={x + barW / 2} y={H - 6} className="tick" textAnchor={i === columns.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}>
                {t.fmt.short.format(c.day)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The same numbers as a table, so nothing depends on hovering. */
export function ChartTable({ columns, series, firstLabel }: { columns: Column[]; series: Series[]; firstLabel?: string }) {
  const t = useT();
  return (
    <details className="table-view">
      <summary>{t.progress.asTable}</summary>
      <table>
        <thead>
          <tr>
            <th>{t.progress.day}</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.map((c, i) => (
            <tr key={c.day}>
              <td>{i === 0 && firstLabel ? firstLabel : capitalize(t.fmt.day.format(c.day))}</td>
              {c.values.map((v, s) => (
                <td key={s}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
