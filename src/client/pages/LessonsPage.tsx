import { isReady, LESSON_LEVELS, ROADMAP, type LessonId, type LessonLevel } from '../../shared/lessons';
import type { MeResponse } from '../../shared/types';
import { LessonMark, LessonPill, type LessonState } from '../components/LessonStatus';
import { PageHead } from '../components/PageHead';
import { useT } from '../i18n';
import { SYLLABUS } from '../lessons/roadmap';
import { useLessons, type LessonsState } from '../lib/lessons';
import { Link } from '../lib/router';

const TOTAL = LESSON_LEVELS.reduce((sum, level) => sum + ROADMAP[level].length, 0);

/** Lecciones: the way from A1 to B2, a card per level, each lesson with how it is going. */
export function LessonsPage({ me, onUnauthorized }: { me: MeResponse; onUnauthorized: () => void }) {
  const t = useT();
  const { progress, failed } = useLessons(true, onUnauthorized);
  const names = me.assistants.map((a) => a.name);
  const connected = names.length
    ? ` ${t.lessons.connected(new Intl.ListFormat(t.locale, { type: 'conjunction' }).format(names))}`
    : '';
  const stateOf = (id: LessonId): LessonState => (isReady(id) ? (progress?.[id]?.status ?? 'todo') : 'soon');
  const passed = Object.values(progress ?? {}).filter((l) => l.status === 'passed').length;

  return (
    <>
      <PageHead title={t.routes.lecciones} sub={t.lessons.sub + connected} />
      {/* Practising needs nothing; saving needs Lacuna connected. Said before the first lesson, not after it. */}
      {names.length === 0 && (
        <section className="card start">
          <span className="piece piece-lg" aria-hidden="true" />
          <div>
            <h2>{t.lessons.connectTitle}</h2>
            <p>{t.lessons.connectText}</p>
          </div>
          <Link to="conectar" className="button">
            {t.lessons.connectButton}
          </Link>
        </section>
      )}
      {failed && (
        <p className="notice" role="alert">
          {t.lessons.loadFailed}
        </p>
      )}
      {progress && (
        <section className="card" aria-labelledby="path-title">
          <h2 id="path-title">{t.lessons.passedOf(passed, TOTAL)}</h2>
          <div className="path" aria-hidden="true">
            {LESSON_LEVELS.map((level) => (
              <div key={level} style={{ flexGrow: ROADMAP[level].length }}>
                <div className="path-bar">
                  {ROADMAP[level].map((id) => (
                    <span key={id} className={`lesson-${stateOf(id)}`} />
                  ))}
                </div>
                {level}
              </div>
            ))}
          </div>
        </section>
      )}
      {LESSON_LEVELS.map((level) => (
        <LevelCard key={level} level={level} stateOf={stateOf} progress={progress} />
      ))}
    </>
  );
}

interface LevelProps {
  level: LessonLevel;
  stateOf: (id: LessonId) => LessonState;
  progress: LessonsState['progress'];
}

function LevelCard({ level, stateOf, progress }: LevelProps) {
  const t = useT();
  return (
    <section className="card roadmap" aria-labelledby={`level-${level}`}>
      <h2 id={`level-${level}`}>
        {level} · {t.lessons.levels[level].name}
      </h2>
      <p className="sub">{t.lessons.levels[level].goal}</p>
      <ol>
        {ROADMAP[level].map((id, i) => {
          const { title, goal } = t.lessons.list[id];
          const state = stateOf(id);
          const mine = isReady(id) ? progress?.[id] : undefined;
          return (
            <li key={id}>
              <LessonMark state={state} number={i + 1} />
              <div className="roadmap-text">
                <h3>{title}</h3>
                <p>{goal}</p>
                <details>
                  <summary>{t.lessons.contents}</summary>
                  <dl>
                    <dt>{t.lessons.grammar}</dt>
                    <dd lang="en">{SYLLABUS[id].grammar.join(' · ')}</dd>
                    <dt>{t.lessons.words}</dt>
                    <dd lang="en">{SYLLABUS[id].words.join(' · ')}</dd>
                  </dl>
                </details>
              </div>
              <div className="roadmap-side">
                {/* Until its state is known, an open lesson shows none rather than a wrong one. */}
                {(state === 'soon' || progress) && <LessonPill state={state} />}
                {state === 'retry' && mine?.goalsMet != null && isReady(id) && (
                  <span className="roadmap-goals">{t.lessons.goalsMet(mine.goalsMet, id)}</span>
                )}
                {isReady(id) && (
                  <Link to={id} className="button-secondary" label={t.lessons.openNamed(title)}>
                    {t.lessons.open}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
