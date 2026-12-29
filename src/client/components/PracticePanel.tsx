import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { isConnected, NAMED, type Practice } from '../lib/practice';
import { Link } from '../lib/router';

/**
 * Where a lesson turns into practice: how, and with which assistant. It says first whether what the learner
 * misses will be saved there. `me` is null for someone without a session.
 */
export function PracticePanel({ me, practice }: { me: MeResponse | null; practice: Practice }) {
  const t = useT();
  const { assistant, surprise } = practice;
  const saved = isConnected(me, assistant);
  return (
    <>
      <fieldset className="field practice-choice">
        <legend className="field-label">{t.practice.how}</legend>
        <div className="choices two">
          {[false, true].map((value) => {
            const { title, hint } = value ? t.practice.surprise : t.practice.asTaught;
            return (
              <label key={title} className={`choice${surprise === value ? ' selected' : ''}`}>
                <input type="radio" name="how" checked={surprise === value} onChange={() => practice.chooseSurprise(value)} />
                <span className="choice-title">{title}</span>
                <span className="choice-hint">{hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="field practice-choice">
        <legend className="field-label">{t.practice.which}</legend>
        <div className="choices">
          {[...NAMED, 'other' as const].map((value) => (
            <label key={value} className={`choice${assistant === value ? ' selected' : ''}`}>
              <input
                type="radio"
                name="assistant"
                value={value}
                checked={assistant === value}
                onChange={() => practice.chooseAssistant(value)}
              />
              <span className="choice-title">{value === 'other' ? t.practice.other : value}</span>
              {me && value !== 'other' && (
                <span className="choice-hint">{isConnected(me, value) ? t.practice.connected : t.practice.notConnected}</span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="practice-note">
        {assistant !== 'other' && saved
          ? t.practice.saves(assistant)
          : me && assistant !== 'other'
            ? t.practice.savesNot(assistant)
            : t.practice.needs}{' '}
        {!saved &&
          (me ? (
            <Link to="conectar" className="text-link">
              {t.practice.howToConnect}
            </Link>
          ) : (
            <a href={t.practice.helpPath} className="text-link">
              {t.practice.howToConnect}
            </a>
          ))}
      </p>
      <button type="button" className="practice-go" onClick={() => practice.start()}>
        {t.practice.start[assistant]}
      </button>
      <p className="practice-status">{practice.status}</p>
      <details className="guide-project">
        <summary>{t.practice.seeScript}</summary>
        <div className="copy multiline">
          <textarea readOnly rows={12} lang="en" value={practice.script} aria-label={t.practice.script} />
        </div>
      </details>
    </>
  );
}
