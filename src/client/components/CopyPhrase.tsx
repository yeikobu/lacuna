import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import { PRACTICE_PHRASE } from '../lib/stats';

/** Copies the phrase that starts a practice conversation with Claude. */
export function CopyPhrase({ className }: { className?: string }) {
  const t = useT();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PRACTICE_PHRASE);
      setState('copied');
    } catch {
      setState('failed'); // no clipboard access: the phrase is on screen to type
    }
  };

  return (
    <button type="button" className={className} onClick={() => void copy()} aria-live="polite">
      {t.copyPhrase[state]}
    </button>
  );
}
