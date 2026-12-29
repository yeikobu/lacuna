import { useEffect } from 'react';
import { levelOf, READY, type ReadyLesson } from '../../shared/lessons';
import type { MeResponse } from '../../shared/types';
import { LessonPill } from '../components/LessonStatus';
import { PageHead } from '../components/PageHead';
import { PracticePanel } from '../components/PracticePanel';
import { useT } from '../i18n';
import { LESSONS } from '../lessons';
import { useLessons } from '../lib/lessons';
import { Link } from '../lib/router';

interface Props {
  route: ReadyLesson;
  me: MeResponse | null;
  onUnauthorized: () => void;
}

/** One lesson, inside the app's shell like every section. Without a session (`me` null) it can be read and practised too. */
export function LessonPage({ route, me, onUnauthorized }: Props) {
  const t = useT();
  const { progress, failed, start, mark } = useLessons(me !== null, onUnauthorized);
  const mine = progress?.[route];
  const status = mine?.status ?? 'todo';
  const lesson = LESSONS[route];
  const lang = lesson.language;
  // The shell names the tab; without a session there is no shell.
  useEffect(() => {
    document.title = `${t.lessons.list[route].title} · Lacuna`;
  }, [route, t]);
  return (
    <>
      <PageHead
        title={t.lessons.list[route].title}
        sub={
          <>
            {t.lessons.list[route].goal} {t.lessons.levelLine(levelOf(route))}
          </>
        }
      >
        {progress && <LessonPill state={status} />}
        {me && (
          <Link to="lecciones" className="button-secondary">
            {t.lessons.all}
          </Link>
        )}
      </PageHead>

      <section className="card lesson" lang={lang}>
        <h2>{lesson.idea.title}</h2>
        <p>{lesson.idea.text}</p>
        <ol>
          {lesson.idea.steps.map(([step, example]) => (
            <li key={step}>
              <strong>{step}</strong> <em lang="en">{example}</em>
            </li>
          ))}
        </ol>
      </section>

      <section className="card lesson">
        <h2>{t.lessons.expressions}</h2>
        <ul className="lesson-rows">
          {lesson.expressions.map(([term, meaning, example]) => (
            <li key={term}>
              <div>
                <strong lang="en">{term}</strong>
                <span lang={lang}>{meaning}</span>
              </div>
              <em lang="en">{example}</em>
            </li>
          ))}
        </ul>
      </section>

      <section className="card lesson">
        <h2>{t.lessons.mistakes}</h2>
        <ul className="lesson-rows">
          {lesson.mistakes.map(({ wrong, right, why }) => (
            <li key={wrong}>
              <div lang="en">
                <s>{wrong}</s>
                <strong>{right}</strong>
              </div>
              <span lang={lang}>{why}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card lesson">
        <h2>{t.lessons.dialogue}</h2>
        <dl className="dialogue">
          {lesson.dialogue.map(([who, line], i) => (
            <div key={i}>
              <dt lang={lang}>{who}</dt>
              <dd lang="en">{line}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card lesson">
        <h2>{t.lessons.exercises}</h2>
        <p>{t.lessons.exercisesHint}</p>
        <div className="exercises">
          {lesson.exercises.map(([task, answers]) => (
            <details key={task}>
              <summary lang={lang}>{task}</summary>
              {answers.map((answer) => (
                <p key={answer} lang="en">
                  {answer}
                </p>
              ))}
            </details>
          ))}
        </div>
      </section>

      <section className="card lesson">
        <div lang={lang}>
          <h2>{lesson.mission.title}</h2>
          <p>{lesson.mission.text}</p>
          <ul>
            {lesson.mission.goals.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        </div>
        <PracticePanel me={me} lesson={lesson} repeating={(mine?.attempts ?? 0) > 0 || status === 'passed'} onStart={() => me && start(route)} />
        {failed && (
          <p className="notice" role="alert">
            {t.lessons.loadFailed}
          </p>
        )}
        {progress && (
          <div className="lesson-result">
            <div>
              <LessonPill state={status} />
              <p>
                {status === 'passed'
                  ? t.lessons.passedNote
                  : status === 'retry' && mine?.goalsMet != null
                    ? t.lessons.retryNote(mine.goalsMet, READY[route].goals)
                    : t.lessons.howToPass(READY[route].goals)}
              </p>
            </div>
            <button type="button" className="secondary" onClick={() => mark(route, status !== 'passed')}>
              {status === 'passed' ? t.lessons.unmark : t.lessons.markPassed}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
