import { useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { handOver, type Assistant } from '../lib/practice';
import { PRACTICE_PHRASE } from '../lib/stats';
import { PracticeButton } from './PracticeButton';

/** Practise the words due: opens the assistant the learner picks with the phrase that starts it. */
export function PracticeWords({ me, className }: { me: MeResponse; className?: string }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const start = (assistant: Assistant) =>
    void handOver(assistant, PRACTICE_PHRASE).then((ok) =>
      setStatus(ok ? t.practice.words.copied[assistant] : t.practice.words.copyFailed(PRACTICE_PHRASE)),
    );
  return (
    <div className="practice-words">
      <PracticeButton me={me} className={className} onPick={start} />
      <p role="status">{status}</p>
    </div>
  );
}
