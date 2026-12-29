/** The shape of what is coming, while it loads: cards with grey lines, so nothing jumps when the data arrives. */
export function CardSkeleton({ lines = 3, button = false }: { lines?: number; button?: boolean }) {
  return (
    <div className="card skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} />
      ))}
      {button && <span className="skeleton-button" />}
    </div>
  );
}

/** A list of rows, as in Palabras. */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="card skeleton skeleton-rows" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
