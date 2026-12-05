// The usage panel for the administrator (task 5.4): how many people use Lacuna and how much, day by day.
//
// The one place that reads words and reviews across users, as an exception to Deck's rule (AGENTS.md): it
// only ever counts, and never returns a row, a term, an email or anyone's id. Only the administrator gets it.

import type { UsageResponse } from '../shared/types';

const DAY = 86_400_000;
export const USAGE_DAYS = 30;

/** Day buckets in the viewer's time zone: an offset in minutes east of UTC, as the browser reports it. */
export async function usageReport(db: D1Database, offsetMinutes: number, now = Date.now()): Promise<UsageResponse> {
  const offset = Math.round(offsetMinutes) * 60; // seconds, for SQLite's unixepoch modifier
  const since = now - (USAGE_DAYS + 1) * DAY;
  const day = (column: string) => `date(${column} / 1000 + ?1, 'unixepoch')`;
  const perDay = (sql: string) => db.prepare(sql).bind(offset, since);

  const [totals, newUsers, words, reviews, active, active7] = await db.batch([
    db.prepare(
      'SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM words) AS words, (SELECT COUNT(*) FROM reviews) AS reviews',
    ),
    perDay(`SELECT ${day('created_at')} AS day, COUNT(*) AS n FROM users WHERE created_at >= ?2 GROUP BY day`),
    perDay(`SELECT ${day('created_at')} AS day, COUNT(*) AS n FROM words WHERE created_at >= ?2 GROUP BY day`),
    perDay(`SELECT ${day('reviewed_at')} AS day, COUNT(*) AS n FROM reviews WHERE reviewed_at >= ?2 GROUP BY day`),
    // Active: saved or reviewed at least one word that day, that is, practised with Claude.
    perDay(
      `SELECT day, COUNT(DISTINCT user_id) AS n FROM (
         SELECT user_id, ${day('created_at')} AS day FROM words WHERE created_at >= ?2
         UNION ALL
         SELECT user_id, ${day('reviewed_at')} AS day FROM reviews WHERE reviewed_at >= ?2
       ) GROUP BY day`,
    ),
    db
      .prepare(
        `SELECT COUNT(DISTINCT user_id) AS n FROM (
           SELECT user_id FROM words WHERE created_at >= ?1 UNION ALL SELECT user_id FROM reviews WHERE reviewed_at >= ?1
         )`,
      )
      .bind(now - 7 * DAY),
  ]);

  type Count = { day: string; n: number };
  const byDay = (result: D1Result | undefined) => Object.fromEntries((result?.results as Count[]).map((r) => [r.day, r.n]));
  const series = { newUsers: byDay(newUsers), words: byDay(words), reviews: byDay(reviews), active: byDay(active) };

  // The last 30 days, oldest first, including days with nothing.
  const days = Array.from({ length: USAGE_DAYS }, (_, i) => {
    const date = new Date(now + offset * 1000 - (USAGE_DAYS - 1 - i) * DAY).toISOString().slice(0, 10);
    return {
      date,
      newUsers: series.newUsers[date] ?? 0,
      active: series.active[date] ?? 0,
      words: series.words[date] ?? 0,
      reviews: series.reviews[date] ?? 0,
    };
  });

  const total = totals?.results[0] as { users: number; words: number; reviews: number };
  return {
    totals: { ...total, activeLast7Days: (active7?.results[0] as { n: number }).n },
    days,
  };
}
