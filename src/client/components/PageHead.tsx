import { useEffect, useRef, type ReactNode } from 'react';
import { hasNavigated } from '../lib/router';

interface Props {
  title: string;
  sub?: ReactNode;
  /** Actions on the right: a secondary button or two. */
  children?: ReactNode;
}

/** A section's heading. After moving between sections it takes focus, so a screen reader announces the new page. */
export function PageHead({ title, sub, children }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (hasNavigated()) ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <header className="page-head">
      <div>
        <h1 ref={ref} tabIndex={-1}>
          {title}
        </h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}
