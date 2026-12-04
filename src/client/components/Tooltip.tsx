import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface TipRow {
  value: string | number;
  label?: string;
  /** Series class for the line key (e.g. "s-ok"); omitted for header rows. */
  series?: string;
}

interface Tip {
  anchor: DOMRect;
  rows: TipRow[];
}

const TooltipContext = createContext<{ show: (anchor: Element, rows: TipRow[]) => void; hide: () => void }>({
  show: () => {},
  hide: () => {},
});

export const useTooltip = () => useContext(TooltipContext);

/** One tooltip for the whole page, positioned above the hovered or focused mark. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const show = useCallback((anchor: Element, rows: TipRow[]) => setTip({ anchor: anchor.getBoundingClientRect(), rows }), []);
  const hide = useCallback(() => setTip(null), []);
  return (
    <TooltipContext.Provider value={{ show, hide }}>
      {children}
      {tip && <TooltipBox tip={tip} />}
    </TooltipContext.Provider>
  );
}

function TooltipBox({ tip }: { tip: Tip }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: -9999, top: -9999 });
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const { anchor } = tip;
    const left = Math.max(8, Math.min(anchor.left + anchor.width / 2 - box.offsetWidth / 2, window.innerWidth - box.offsetWidth - 8));
    let top = anchor.top - box.offsetHeight - 8;
    if (top < 8) top = anchor.bottom + 8;
    setPos({ left, top });
  }, [tip]);
  return (
    <div ref={ref} className="tooltip" role="status" style={pos}>
      {tip.rows.map((row, i) => (
        <div className="tip-row" key={i}>
          {row.series && <span className={`tip-key ${row.series}`} />}
          <strong>{row.value}</strong>
          {row.label && <span>{row.label}</span>}
        </div>
      ))}
    </div>
  );
}
