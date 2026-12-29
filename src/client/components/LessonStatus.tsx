import { isReady, type LessonId, type LessonStatus as Status } from '../../shared/lessons';
import { useT } from '../i18n';
import type { LessonsState } from '../lib/lessons';

export type LessonState = Status | 'todo' | 'soon';

export const stateOf = (id: LessonId, progress: LessonsState['progress']): LessonState =>
  isReady(id) ? (progress?.[id]?.status ?? 'todo') : 'soon';

/** How a lesson is going, in words with a dot of its colour. */
export function LessonPill({ state }: { state: LessonState }) {
  const t = useT();
  return (
    <span className={`pill lesson-pill lesson-${state}`}>
      <span className="dot" aria-hidden="true" />
      {t.lessons.status[state]}
    </span>
  );
}

/** The step's circle on the roadmap: its number, or a tick once passed. */
export function LessonMark({ state, number }: { state: LessonState; number: number }) {
  return (
    <span className={`lesson-mark lesson-${state}`} aria-hidden="true">
      {state === 'passed' ? (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 12.5 4 4 8-9" />
        </svg>
      ) : (
        number
      )}
    </span>
  );
}
