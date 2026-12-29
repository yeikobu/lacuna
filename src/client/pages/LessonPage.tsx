import { useEffect, useRef, useState } from 'react';
import { levelOf, nextLesson, READY, type LessonProgress, type ReadyLesson } from '../../shared/lessons';
import type { MeResponse } from '../../shared/types';
import { LessonResult } from '../components/LessonResult';
import { LessonPill } from '../components/LessonStatus';
import { PageHead } from '../components/PageHead';
import { PracticePanel } from '../components/PracticePanel';
import { useT } from '../i18n';
import { LESSONS } from '../lessons';
import { SYLLABUS } from '../lessons/roadmap';
import { useLessons } from '../lib/lessons';
import { usePractice } from '../lib/practice';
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
  const practice = usePractice(me, lesson, (mine?.attempts ?? 0) > 0 || status === 'passed', () => me && start(route));

  // Passed while the learner was away with their assistant, not on opening a lesson passed before.
  const [justPassed, setJustPassed] = useState(false);
  const before = useRef<LessonProgress | 'none' | null>(null);
  useEffect(() => {
    if (!progress) return;
    const last = before.current;
    before.current = mine ?? 'none';
    if (last === null || mine?.status !== 'passed') return;
    const attempts = last === 'none' ? 0 : last.attempts;
    if ((last === 'none' || last.status !== 'passed') && mine.attempts > attempts) setJustPassed(true);
  }, [progress, mine]);

  // The button in reach steps aside while the panel's own is on screen.
  const panel = useRef<HTMLElement>(null);
  const [buttonSeen, setButtonSeen] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setButtonSeen(entry!.isIntersecting));
    const button = panel.current?.querySelector('.practice-go');
    if (button) watcher.observe(button);
    return () => watcher.disconnect();
  }, []);

  const showResult = Boolean(mine && (status === 'passed' || (status === 'retry' && mine.goalsMet !== null)));
  const repeatWithSurprise = () => {
    setJustPassed(false);
    practice.start(true);
  };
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
        {progress && !showResult && <LessonPill state={status} />}
        {me && (
          <Link to="lecciones" className="button-secondary">
            {t.lessons.all}
          </Link>
        )}
        {!justPassed && (
          <button type="button" className="practice-top" onClick={() => practice.start()}>
            {t.practice.start[practice.assistant]}
          </button>
        )}
      </PageHead>
      {practice.status && !buttonSeen && !justPassed && <p className="notice practice-said">{practice.status}</p>}

      {progress && mine && showResult && (
        <LessonResult
          mine={mine}
          progress={progress}
          next={nextLesson(Object.values(progress), me?.settings.level ?? null, route)}
          justPassed={justPassed}
          onRepeat={repeatWithSurprise}
        />
      )}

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
        <p className="lesson-grammar" lang={t.locale}>
          {t.lessons.grammar}: <span lang="en">{SYLLABUS[route].grammar.join(' · ')}</span>
        </p>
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

      <section className="card lesson" id="practice" ref={panel}>
        <div lang={lang}>
          <h2>{lesson.mission.title}</h2>
          <p>{lesson.mission.text}</p>
          <ul>
            {lesson.mission.goals.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        </div>
        <PracticePanel me={me} practice={practice} />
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

      {/* On phones, always in reach above the tab bar; on wide screens it is in the heading. */}
      {!buttonSeen && !justPassed && (
        <div className="practice-dock">
          {practice.status && <p>{practice.status}</p>}
          <button type="button" onClick={() => practice.start()}>
            {t.practice.start[practice.assistant]}
          </button>
          <a href="#practice" className="button-secondary">
            {t.practice.change}
          </a>
        </div>
      )}
      <p className="sr-only" role="status">
        {practice.status}
      </p>
    </>
  );
}
