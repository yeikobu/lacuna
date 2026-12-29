import { useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { isConnected, NAMED, usualAssistant, type Assistant } from '../lib/practice';
import { Modal } from './Modal';

interface Props {
  me: MeResponse | null;
  /** "Practise with your assistant" unless the button says something more precise. */
  label?: string;
  className?: string;
  onPick: (assistant: Assistant) => void;
}

/**
 * Starts practice with whichever assistant the learner wants: the button names none, and a small window (a sheet
 * on phones) asks which. Choosing one opens it at once.
 */
export function PracticeButton({ me, label, className, onPick }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const usual = usualAssistant(me);
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {label ?? t.practice.open}
      </button>
      <Modal small open={open} title={t.practice.which} onClose={() => setOpen(false)}>
        <ul className="assistants">
          {[...NAMED, 'other' as const].map((assistant) => (
            <li key={assistant}>
              <button
                type="button"
                className="secondary"
                autoFocus={assistant === usual}
                onClick={() => {
                  setOpen(false);
                  onPick(assistant);
                }}
              >
                <span className="assistants-text">
                  {assistant === 'other' ? t.practice.other : assistant}
                  {(me || assistant === 'other') && (
                    <span className="assistants-hint">
                      {assistant === 'other'
                        ? t.practice.otherHint
                        : isConnected(me, assistant)
                          ? t.practice.connected
                          : t.practice.notConnected}
                    </span>
                  )}
                </span>
                <span className="chevron" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
