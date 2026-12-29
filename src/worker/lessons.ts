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

interface PracticeRow {
  lesson: string;
  goals_met: number;
  practised_at: number;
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

  /** Every practice recorded, oldest first: for the data download. */
  async practices(): Promise<PracticeRow[]> {
    const { results } = await this.db
      .prepare('SELECT lesson, goals_met, practised_at FROM lesson_practices WHERE user_id = ? ORDER BY practised_at')
      .bind(this.userId)
      .all<PracticeRow>();
    return results;
  }

  /** When lessons were practised since a moment (`t`): the dashboard batches it with its other figures. */
  practisedSinceStatement(since: number): D1PreparedStatement {
    return this.db
      .prepare('SELECT practised_at AS t FROM lesson_practices WHERE user_id = ? AND practised_at >= ? ORDER BY practised_at')
      .bind(this.userId, since);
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
   * once stays passed, and its progress keeps the best attempt; each one is also kept with its date, for the
   * streak and the calendar.
   */
  async record(lesson: ReadyLesson, goalsMet: number): Promise<LessonProgress> {
    const now = Date.now();
    const passed = goalsMet >= READY[lesson].goals;
    const progress = this.db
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
      .bind(this.userId, lesson, passed ? 'passed' : 'retry', goalsMet, now, passed ? now : null);
    const practice = this.db
      .prepare('INSERT INTO lesson_practices (user_id, lesson, goals_met, practised_at) VALUES (?, ?, ?, ?)')
      .bind(this.userId, lesson, goalsMet, now);
    const [recorded] = await this.db.batch<LessonRow>([progress, practice]);
    const row = recorded!.results[0]!;
    return { lesson, status: row.status, goalsMet: row.goals_met, attempts: row.attempts };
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

  deleteAllStatements(): D1PreparedStatement[] {
    return ['lesson_practices', 'lesson_progress'].map((table) =>
      this.db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(this.userId),
    );
  }
}
