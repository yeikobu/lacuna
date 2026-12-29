import { useState } from 'react';
import { isReady, LESSON_LEVELS, levelOf, nextLesson, READY, ROADMAP, type LessonId, type LessonLevel } from '../../shared/lessons';
import type { MeResponse } from '../../shared/types';
import { LessonMark, LessonPill, stateOf } from '../components/LessonStatus';
import { PageHead } from '../components/PageHead';
import { CardSkeleton } from '../components/Skeleton';
import { useT } from '../i18n';
import { SYLLABUS } from '../lessons/roadmap';
import { useLessons, type LessonsState } from '../lib/lessons';
import { Link } from '../lib/router';

/** Lecciones: the lesson to go on with first, then the way from A1 to B2, one level at a time. */
export function LessonsPage({ me, onUnauthorized }: { me: MeResponse; onUnauthorized: () => void }) {
  const t = useT();
  const { progress, failed } = useLessons(true, onUnauthorized);
  const [picked, setPicked] = useState<LessonLevel | null>(null);
  const next = progress && nextLesson(Object.values(progress), me.settings.level);
  const level = picked ?? (next ? levelOf(next) : 'A1');

  return (
    <>
      <PageHead title={t.routes.lecciones} sub={t.lessons.sub} />
      {failed && (
        <p className="notice" role="alert">
          {t.lessons.loadFailed}
        </p>
      )}
      {!progress && !failed && <CardSkeleton lines={2} button />}
      {next && <NextLesson id={next} progress={progress} />}
      {/* Practising needs nothing; saving needs Lacuna connected. Said before the first lesson, not after it. */}
      {me.assistants.length === 0 && (
        <section className="card start">
          <span className="piece piece-lg" aria-hidden="true" />
          <div>
            <h2>{t.lessons.connectTitle}</h2>
            <p>{t.lessons.connectText}</p>
          </div>
          <Link to="conectar" className="button-secondary">
            {t.lessons.connectButton}
          </Link>
        </section>
      )}
      <div className="segmented levels" role="group" aria-label={t.lessons.level}>
        {LESSON_LEVELS.map((l) => {
          const passed = ROADMAP[l].filter((id) => stateOf(id, progress) === 'passed').length;
          return (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => setPicked(l)}>
              {l}
              {passed > 0 && <span className="levels-count">{t.lessons.passedOf(passed, ROADMAP[l].length)}</span>}
            </button>
          );
        })}
      </div>
      <Level key={level} level={level} progress={progress} />
    </>
  );
}

/** "Go on here": the lesson to continue with, and why. */
export function NextLesson({ id, progress, secondary }: { id: keyof typeof READY; progress: LessonsState['progress']; secondary?: boolean }) {
  const t = useT();
  const mine = progress?.[id];
  const state = stateOf(id, progress);
  const goals = READY[id].goals;
  return (
    <section className="card next-lesson" aria-labelledby="next-lesson">
      <div>
        <p className="next-kicker">{t.lessons.next.label}</p>
        <h2 id="next-lesson">{t.lessons.list[id].title}</h2>
        <p>
          {state === 'retry' && mine?.goalsMet != null
            ? t.lessons.result.missing(goals - mine.goalsMet)
            : `${levelOf(id)} · ${t.lessons.list[id].goal}`}
        </p>
      </div>
      <Link to={id} className={secondary ? 'button-secondary' : 'button'}>
        {state === 'retry' ? t.lessons.next.retry : state === 'studying' ? t.lessons.next.goOn : t.lessons.next.start}
      </Link>
    </section>
  );
}

/** One level's lessons: a row each, the whole row the link; those passed, folded into one. */
function Level({ level, progress }: { level: LessonLevel; progress: LessonsState['progress'] }) {
  const t = useT();
  const rows = ROADMAP[level].map((id: LessonId, i) => ({ id, number: i + 1, state: stateOf(id, progress) }));
  const passed = rows.filter((row) => row.state === 'passed');
  const rest = rows.filter((row) => row.state !== 'passed');

  const row = ({ id, number, state }: (typeof rows)[number]) => {
    const { title, goal } = t.lessons.list[id];
    const body = (
      <>
        <LessonMark state={state} number={number} />
        <span className="roadmap-text">
          <span className="roadmap-title">{title}</span>
          <span className="roadmap-goal">{goal}</span>
        </span>
        {/* Until its state is known, an open lesson shows none rather than a wrong one. */}
        {(state === 'soon' || progress) && state !== 'todo' && <LessonPill state={state} />}
        <span className="chevron" aria-hidden="true" />
      </>
    );
    return (
      <li key={id}>
        {isReady(id) ? (
          <Link to={id} className="roadmap-row">
            {body}
          </Link>
        ) : (
          // Not written yet: what it will teach.
          <details>
            <summary className="roadmap-row">{body}</summary>
            <dl>
              <dt>{t.lessons.grammar}</dt>
              <dd lang="en">{SYLLABUS[id].grammar.join(' · ')}</dd>
              <dt>{t.lessons.words}</dt>
              <dd lang="en">{SYLLABUS[id].words.join(' · ')}</dd>
            </dl>
          </details>
        )}
      </li>
    );
  };

  return (
    <section className="card roadmap" aria-labelledby="level-title">
      <h2 id="level-title">
        {level} · {t.lessons.levels[level].name}
      </h2>
      <p className="sub">{t.lessons.levels[level].goal}</p>
      <ul>
        {passed.length > 0 && (
          <li>
            <details open={rest.length === 0}>
              <summary className="roadmap-row">
                <LessonMark state="passed" number={0} />
                <span className="roadmap-text">
                  <span className="roadmap-title">{t.lessons.passedCount(passed.length)}</span>
                  <span className="roadmap-goal">{passed.map(({ id }) => t.lessons.list[id].title).join(' · ')}</span>
                </span>
                <span className="chevron" aria-hidden="true" />
              </summary>
              <ul>{passed.map(row)}</ul>
            </details>
          </li>
        )}
        {rest.map(row)}
      </ul>
    </section>
  );
}
