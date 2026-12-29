import { useRef, useState } from 'react';
import { assistantUrl } from '../../shared/assistants';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { withVariation } from '../lessons/script';
import type { Lesson } from '../lessons/types';
import { Link } from '../lib/router';

const NAMED = ['Claude', 'ChatGPT'] as const;
type Choice = (typeof NAMED)[number] | 'other';

/** Claude takes the script in the address too; the copy is there in case it opens empty. */
function addressOf(choice: Choice, script: string): string | null {
  if (choice === 'other') return null;
  const url = assistantUrl(choice);
  return url && choice === 'Claude' ? `${url}?q=${encodeURIComponent(script)}` : url;
}

interface Props {
  me: MeResponse | null;
  lesson: Lesson;
  /** The lesson already has a result: this is doing it again. */
  repeating: boolean;
  onStart: () => void;
}

/**
 * Where a lesson turns into practice. Lacuna never talks to the assistant: it copies the script and opens the
 * assistant the learner chose, who sends it from their own account. It says first whether what they miss will
 * be saved there. Practised again, the lesson is offered with a surprise: one of its variations, a different
 * one each time. `me` is null for someone without a session.
 */
export function PracticePanel({ me, lesson, repeating, onStart }: Props) {
  const t = useT();
  const isConnected = (name: string) => me?.assistants.some((a) => a.name === name) ?? false;
  const [choice, setChoice] = useState<Choice>(() => NAMED.find(isConnected) ?? 'Claude');
  const [status, setStatus] = useState('');

  const { variations } = lesson;
  // Until the learner chooses, it depends on whether they are repeating, which is known a moment after opening.
  const [picked, setPicked] = useState<boolean | null>(null);
  const surprise = picked ?? repeating;
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * variations.length));
  const used = useRef(false);
  const scriptAt = (n: number) => (surprise ? withVariation(lesson.script, variations[n % variations.length]!) : lesson.script);

  const start = () => {
    // A surprise already practised gives way to the next one.
    const now = surprise && used.current ? turn + 1 : turn;
    setTurn(now);
    used.current ||= surprise;
    const script = scriptAt(now);
    const address = addressOf(choice, script);
    // Copy first: once the new tab has the focus, the browser refuses the clipboard.
    const copied = navigator.clipboard.writeText(script).then(
      () => true,
      () => false,
    );
    onStart();
    if (address) window.open(address, '_blank', 'noopener');
    void copied.then((ok) => setStatus(ok ? t.practice.copied[choice] : t.practice.copyFailed));
  };

  const saved = choice !== 'other' && isConnected(choice);
  return (
    <>
      <fieldset className="field practice-choice">
        <legend className="field-label">{t.practice.how}</legend>
        <div className="choices two">
          {[false, true].map((value) => {
            const { title, hint } = value ? t.practice.surprise : t.practice.asTaught;
            return (
              <label key={title} className={`choice${surprise === value ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="how"
                  checked={surprise === value}
                  onChange={() => {
                    setPicked(value);
                    setStatus('');
                  }}
                />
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
            <label key={value} className={`choice${choice === value ? ' selected' : ''}`}>
              <input
                type="radio"
                name="assistant"
                value={value}
                checked={choice === value}
                onChange={() => {
                  setChoice(value);
                  setStatus('');
                }}
              />
              <span className="choice-title">{value === 'other' ? t.practice.other : value}</span>
              {me && value !== 'other' && (
                <span className="choice-hint">{isConnected(value) ? t.practice.connected : t.practice.notConnected}</span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="practice-note">
        {saved ? t.practice.saves(choice) : me && choice !== 'other' ? t.practice.savesNot(choice) : t.practice.needs}{' '}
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
      <button type="button" onClick={start}>
        {t.practice.start[choice]}
      </button>
      <p className="practice-status" role="status">
        {status}
      </p>
      <details className="guide-project">
        <summary>{t.practice.seeScript}</summary>
        <div className="copy multiline">
          <textarea readOnly rows={12} lang="en" value={scriptAt(turn)} aria-label={t.practice.script} />
        </div>
      </details>
    </>
  );
}
