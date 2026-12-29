import type { ReactNode } from 'react';

/**
 * A lesson: a situation to prepare and then practise with an assistant. Its content is written for speakers
 * of one language, so it lives here and not in the catalogues; the page around it follows the interface.
 */
export interface Lesson {
  /** The language the explanations are written in. */
  language: string;
  idea: { title: string; text: ReactNode; steps: [string, string][] };
  /** The expression, what it means and an example. */
  expressions: [string, string, string][];
  mistakes: { wrong: string; right: string; why: ReactNode }[];
  dialogue: [string, string][];
  /** What to say, and the answers that work. */
  exercises: [string, string[]][];
  mission: { title: string; text: string; goals: string[] };
  /** What the learner sends their assistant: the scene, how to play it and what to save. */
  script: string;
  /**
   * What can be different when the lesson is practised again, addressed to the assistant. Each changes the scene
   * and never the goals, so a pass means the same; the learner isn't told what it is.
   */
  variations: string[];
}
