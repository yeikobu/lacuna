import { useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { handOver, type Assistant } from '../lib/practice';
import { PRACTICE_PHRASE } from '../lib/stats';
import { PracticeButton } from './PracticeButton';

interface Props {
  me: MeResponse;
  className?: string;
  /** What to tell the assistant; by default, to practise the words due. */
  phrase?: string;
  label?: string;
}

/** Practise words: opens the assistant the learner picks with the phrase that starts it. */
export function PracticeWords({ me, className, phrase = PRACTICE_PHRASE, label }: Props) {
  const t = useT();
  const [status, setStatus] = useState('');
  const start = (assistant: Assistant) =>
    void handOver(assistant, phrase).then((ok) =>
      setStatus(ok ? t.practice.words.copied[assistant] : t.practice.words.copyFailed(phrase)),
    );
  return (
    <div className="practice-words">
      <PracticeButton me={me} className={className} label={label} onPick={start} />
      <p role="status">{status}</p>
    </div>
  );
}
