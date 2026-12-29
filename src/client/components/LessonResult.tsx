import { useEffect, useRef } from 'react';
import { levelOf, READY, ROADMAP, type LessonProgress, type ReadyLesson } from '../../shared/lessons';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import type { LessonsState } from '../lib/lessons';
import type { Assistant } from '../lib/practice';
import { Link } from '../lib/router';
import { stateOf } from './LessonStatus';
import { PracticeButton } from './PracticeButton';

interface Props {
  me: MeResponse | null;
  mine: LessonProgress;
  progress: NonNullable<LessonsState['progress']>;
  next: ReadyLesson | null;
  /** The assistant has just recorded it: the one moment worth a flourish. */
  justPassed: boolean;
  onRepeat: (assistant: Assistant) => void;
}

/** A filled piece per goal met. */
function Goals({ met, goals }: { met: number; goals: number }) {
  return (
    <div className="path-bar goals" aria-hidden="true">
      {Array.from({ length: goals }, (_, i) => (
        <span key={i} className={i < met ? 'lesson-passed' : 'lesson-todo'} />
      ))}
    </div>
  );
}

/** How the lesson went, first thing on its page, and what comes next. */
export function LessonResult({ me, mine, progress, next, justPassed, onRepeat }: Props) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const goals = READY[mine.lesson].goals;
  const passed = mine.status === 'passed';
  const level = levelOf(mine.lesson);
  const passedInLevel = ROADMAP[level].filter((id) => stateOf(id, progress) === 'passed').length;

  // The learner comes back from another tab: bring them to the result, and let a screen reader say it.
  useEffect(() => {
    if (!justPassed) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [justPassed]);

  return (
    <section className={`card result${justPassed ? ' result-new' : ''}`}>
      {passed && (
        <span className="result-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 12.5 4 4 8-9" pathLength={1} />
          </svg>
        </span>
      )}
      <div className="result-text">
        <h2 ref={heading} tabIndex={-1}>
          {passed ? t.lessons.result.passed : t.lessons.result.missing(goals - (mine.goalsMet ?? 0))}
        </h2>
        {mine.goalsMet !== null && <Goals met={mine.goalsMet} goals={goals} />}
        <p>
          {mine.goalsMet !== null && `${t.lessons.goalsMet(mine.goalsMet, mine.lesson)}. `}
          {passed ? t.lessons.result.level(passedInLevel, ROADMAP[level].length, level) : t.lessons.result.again}
        </p>
      </div>
      {passed && (
        <div className="result-actions">
          {next && (
            <Link to={next} className={justPassed ? 'button' : 'button-secondary'}>
              {t.lessons.result.next(t.lessons.list[next].title)}
            </Link>
          )}
          {justPassed && (
            <PracticeButton me={me} className="secondary" label={t.lessons.result.surprise} onPick={onRepeat} />
          )}
        </div>
      )}
    </section>
  );
}
