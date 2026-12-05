import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useT } from '../i18n';

interface Props {
  open: boolean;
  title: string;
  /** Called once the window has finished closing (after its exit animation). */
  onClose: () => void;
  children: ReactNode;
  /** A narrow window, for a short question such as a confirmation. */
  small?: boolean;
}

/** Longest exit animation plus a margin: closes anyway if no animationend arrives (reduced motion, hidden tab). */
const EXIT_FALLBACK_MS = 400;

/**
 * A window over the page: the native <dialog> (focus kept inside, Esc to close, focus back to the button that
 * opened it), with an entrance and an exit animation. Closing first plays the exit, then closes the dialog.
 */
export function Modal({ open, title, onClose, children, small }: Props) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, setState] = useState<'closed' | 'open' | 'closing'>('closed');

  const finish = useCallback(() => {
    const dialog = ref.current;
    if (dialog?.open) dialog.close();
    setState('closed');
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => setState((s) => (s === 'open' ? 'closing' : s)), []);

  // Follow the parent: open shows the window, open=false plays the exit.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setState('open');
    } else if (!open && dialog.open) {
      requestClose();
    }
  }, [open, requestClose]);

  useEffect(() => {
    if (state !== 'closing') return;
    const timer = setTimeout(finish, EXIT_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [state, finish]);

  return (
    <dialog
      ref={ref}
      className={`modal${small ? ' modal-small' : ''}`}
      data-state={state}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault(); // Esc: play the exit instead of closing at once
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose(); // a click on the backdrop
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && state === 'closing') finish();
      }}
    >
      {state !== 'closed' && (
        <div className="modal-panel">
          <header className="modal-head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="modal-close" onClick={requestClose} aria-label={t.common.close}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      )}
    </dialog>
  );
}
