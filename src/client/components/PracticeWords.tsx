import { useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { handOver, usualAssistant } from '../lib/practice';
import { PRACTICE_PHRASE } from '../lib/stats';

/** One press to practise the words due: opens the learner's assistant with the phrase that starts it. */
export function PracticeWords({ me, className }: { me: MeResponse; className?: string }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const assistant = usualAssistant(me);
  const start = () =>
    void handOver(assistant, PRACTICE_PHRASE).then((ok) =>
      setStatus(ok ? t.practice.words.copied[assistant] : t.practice.words.copyFailed(PRACTICE_PHRASE)),
    );
  return (
    <div className="practice-words">
      <button type="button" className={className} onClick={start}>
        {t.practice.words.start[assistant]}
      </button>
      <p role="status">{status}</p>
    </div>
  );
}
