import { useRef, useState } from 'react';
import { assistantUrl } from '../../shared/assistants';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { withVariation } from '../lessons/script';
import type { Lesson } from '../lessons/types';

/** The assistants practice can open; "other" only gets the text copied. */
export const NAMED = ['Claude', 'ChatGPT'] as const;
export type Assistant = (typeof NAMED)[number] | 'other';

const LAST = 'lacuna-assistant';

export const isConnected = (me: MeResponse | null, name: Assistant) => me?.assistants.some((a) => a.name === name) ?? false;

/** The assistant last practised with in this browser, or else the one connected, or else Claude. */
export function usualAssistant(me: MeResponse | null): Assistant {
  try {
    const last = localStorage.getItem(LAST);
    if (last === 'other' || NAMED.some((name) => name === last)) return last as Assistant;
  } catch {
    // No storage: choose from what is connected.
  }
  return NAMED.find((name) => isConnected(me, name)) ?? (me?.assistants.length ? 'other' : 'Claude');
}

/** Claude takes the text in the address too; the copy is there in case it opens empty. */
function addressOf(assistant: Assistant, text: string): string | null {
  if (assistant === 'other') return null;
  const url = assistantUrl(assistant);
  return url && assistant === 'Claude' ? `${url}?q=${encodeURIComponent(text)}` : url;
}

/**
 * Hands a text to the learner's assistant: Lacuna never talks to it, the learner sends it from their own
 * account. Resolves to whether it was copied.
 */
export function handOver(assistant: Assistant, text: string): Promise<boolean> {
  // Copy first: once the new tab has the focus, the browser refuses the clipboard.
  const copied = navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
  const address = addressOf(assistant, text);
  if (address) window.open(address, '_blank', 'noopener');
  try {
    localStorage.setItem(LAST, assistant);
  } catch {
    // It only saves choosing again.
  }
  return copied;
}

export interface Practice {
  assistant: Assistant;
  chooseAssistant: (assistant: Assistant) => void;
  /** Something in the scene changes and the learner isn't told what. */
  surprise: boolean;
  chooseSurprise: (surprise: boolean) => void;
  script: string;
  /** Opens an assistant with the script. What is given here overrides the choices, and becomes them. */
  start: (override?: { assistant?: Assistant; surprise?: boolean }) => void;
  /** What happened with the last start, for the learner to read. */
  status: string;
}

/**
 * Practising one lesson, shared by the panel at its end and the button always in reach. Practised again, the
 * lesson is offered with a surprise: one of its variations, a different one each time.
 */
export function usePractice(me: MeResponse | null, lesson: Lesson, repeating: boolean, onStart: () => void): Practice {
  const t = useT();
  const { variations } = lesson;
  const [assistant, setAssistant] = useState<Assistant>(() => usualAssistant(me));
  // Until the learner chooses, it depends on whether they are repeating, which is known a moment after opening.
  const [picked, setPicked] = useState<boolean | null>(null);
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * variations.length));
  const [status, setStatus] = useState('');
  const used = useRef(false);
  const surprise = picked ?? repeating;
  const scriptOf = (withSurprise: boolean, n: number) =>
    withSurprise ? withVariation(lesson.script, variations[n % variations.length]!) : lesson.script;

  return {
    assistant,
    chooseAssistant: (next) => {
      setAssistant(next);
      setStatus('');
    },
    surprise,
    chooseSurprise: (next) => {
      setPicked(next);
      setStatus('');
    },
    script: scriptOf(surprise, turn),
    start: (override) => {
      const now = override?.surprise ?? surprise;
      const which = override?.assistant ?? assistant;
      if (override?.surprise !== undefined) setPicked(override.surprise);
      setAssistant(which);
      // A surprise already practised gives way to the next one.
      const n = now && used.current ? turn + 1 : turn;
      setTurn(n);
      used.current ||= now;
      onStart();
      void handOver(which, scriptOf(now, n)).then((ok) =>
        setStatus(ok ? t.practice.copied[which] : t.practice.copyFailed),
      );
    },
    status,
  };
}
