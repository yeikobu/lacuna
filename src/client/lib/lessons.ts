import { useCallback, useEffect, useState } from 'react';
import type { LessonProgress, ReadyLesson } from '../../shared/lessons';
import { api, UnauthorizedError } from '../api';

export interface LessonsState {
  /** null while loading, or if it could not be loaded: then nothing is said about how lessons are going. */
  progress: Partial<Record<ReadyLesson, LessonProgress>> | null;
  failed: boolean;
  start: (lesson: ReadyLesson) => void;
  mark: (lesson: ReadyLesson, passed: boolean) => void;
}

/**
 * How the learner's lessons are going. The assistant records results while this page waits in another tab, so
 * it asks again whenever the page comes back into view. Not `enabled`: nobody is signed in, nothing to ask.
 */
export function useLessons(enabled: boolean, onUnauthorized: () => void): LessonsState {
  const [progress, setProgress] = useState<LessonsState['progress']>(null);
  const [failed, setFailed] = useState(false);

  const run = useCallback(
    (request: Promise<{ lessons: LessonProgress[] }>, signal?: AbortSignal) =>
      request
        .then(({ lessons }) => {
          if (signal?.aborted) return;
          setProgress(Object.fromEntries(lessons.map((l) => [l.lesson, l])));
          setFailed(false);
        })
        .catch((error) => {
          if (signal?.aborted) return;
          if (error instanceof UnauthorizedError) onUnauthorized();
          else setFailed(true);
        }),
    [onUnauthorized],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState === 'visible') void run(api.lessons(controller.signal), controller.signal);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [enabled, run]);

  return {
    progress,
    failed,
    start: (lesson) => void run(api.startLesson(lesson)),
    mark: (lesson, passed) => void run(api.markLesson(lesson, passed)),
  };
}
