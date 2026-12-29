// How one user is doing in the lessons (Lecciones). Like Deck for words: every query is scoped to that user.

import { isReady, READY, type LessonProgress, type LessonStatus, type ReadyLesson } from '../shared/lessons';
import type { UserId } from './deck';

interface LessonRow {
  lesson: string;
  status: LessonStatus;
  goals_met: number | null;
  attempts: number;
  started_at: number;
  passed_at: number | null;
  updated_at: number;
}

const COLUMNS = 'lesson, status, goals_met, attempts, started_at, passed_at, updated_at';

export class Lessons {
  constructor(
    private readonly db: D1Database,
    private readonly userId: UserId,
  ) {}

  /** Every row, as stored: for the data download. */
  async rows(): Promise<LessonRow[]> {
    const { results } = await this.db
      .prepare(`SELECT ${COLUMNS} FROM lesson_progress WHERE user_id = ? ORDER BY started_at`)
      .bind(this.userId)
      .all<LessonRow>();
    return results;
  }

  async list(): Promise<LessonProgress[]> {
    // A lesson can be withdrawn or renamed: rows of ids that no longer exist stay out.
    return (await this.rows()).flatMap(({ lesson, status, goals_met, attempts }) =>
      isReady(lesson) ? [{ lesson, status, goalsMet: goals_met, attempts }] : [],
    );
  }

  /** The learner set off to practise. Changes nothing in a lesson already under way or passed. */
  async start(lesson: ReadyLesson): Promise<void> {
    const now = Date.now();
    await this.db
      .prepare("INSERT OR IGNORE INTO lesson_progress (user_id, lesson, status, started_at, updated_at) VALUES (?, ?, 'studying', ?, ?)")
      .bind(this.userId, lesson, now, now)
      .run();
  }

  /**
   * An attempt judged by the assistant: passed with every goal met, otherwise to try again. A lesson passed
   * once stays passed, and the best attempt is the one kept.
   */
  async record(lesson: ReadyLesson, goalsMet: number): Promise<LessonProgress> {
    const now = Date.now();
    const passed = goalsMet >= READY[lesson].goals;
    const row = await this.db
      .prepare(
        `INSERT INTO lesson_progress (user_id, lesson, status, goals_met, attempts, started_at, passed_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?5)
         ON CONFLICT (user_id, lesson) DO UPDATE SET
           status = CASE WHEN status = 'passed' THEN 'passed' ELSE excluded.status END,
           goals_met = MAX(COALESCE(goals_met, 0), excluded.goals_met),
           attempts = attempts + 1,
           passed_at = COALESCE(passed_at, excluded.passed_at),
           updated_at = excluded.updated_at
         RETURNING ${COLUMNS}`,
      )
      .bind(this.userId, lesson, passed ? 'passed' : 'retry', goalsMet, now, passed ? now : null)
      .first<LessonRow>();
    return { lesson, status: row!.status, goalsMet: row!.goals_met, attempts: row!.attempts };
  }

  /** The learner decides: passed, or back to studying (for whoever practises without Lacuna connected). */
  async mark(lesson: ReadyLesson, passed: boolean): Promise<void> {
    const now = Date.now();
    await this.db
      .prepare(
        `INSERT INTO lesson_progress (user_id, lesson, status, started_at, passed_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?4)
         ON CONFLICT (user_id, lesson) DO UPDATE SET status = excluded.status, passed_at = excluded.passed_at, updated_at = excluded.updated_at`,
      )
      .bind(this.userId, lesson, passed ? 'passed' : 'studying', now, passed ? now : null)
      .run();
  }

  deleteAllStatement(): D1PreparedStatement {
    return this.db.prepare('DELETE FROM lesson_progress WHERE user_id = ?').bind(this.userId);
  }
}
