// Figures for Inicio and Progreso, bucketed into the viewer's own days.

import type { StatsResponse } from '../../shared/types';
import type { Column } from '../components/ColumnChart';
import { addDays, DAY, startOfDay } from './days';

/** What to say to Claude to start practising: a practice conversation opens with get_practice_words. */
export const PRACTICE_PHRASE = "Let's practise my Lacuna words.";

export interface ActivityDay {
  day: number;
  reviews: number;
}

export function derive({ now, reviews, upcoming }: StatsResponse) {
  const today = startOfDay(now);
  const byDay = new Map<number, [ok: number, fail: number]>();
  for (const { t, r } of reviews) {
    const k = startOfDay(t);
    const e = byDay.get(k) ?? [0, 0];
    e[r > 1 ? 0 : 1]++;
    byDay.set(k, e);
  }

  const todayCounts = byDay.get(today);
  const recent = reviews.filter((x) => x.t >= now - 30 * DAY);
  const rate = recent.length ? Math.round((100 * recent.filter((x) => x.r > 1).length) / recent.length) : null;

  // Consecutive days with reviews, ending today (or yesterday if nothing yet today).
  let streak = 0;
  for (let d = byDay.has(today) ? today : addDays(today, -1); byDay.has(d); d = addDays(d, -1)) streak++;

  const reviewDays: Column[] = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(today, i - 29);
    return { day, values: [...(byDay.get(day) ?? [0, 0])] };
  });

  const upcomingDays: Column[] = Array.from({ length: 14 }, (_, i) => ({ day: addDays(today, i), values: [0] }));
  for (const t of upcoming) {
    const idx = Math.max(0, Math.round((startOfDay(t) - today) / DAY)); // overdue counts as today
    if (idx < 14) upcomingDays[idx]!.values[0]!++;
  }
  const nextDue = upcoming.filter((t) => t > now).sort((a, b) => a - b)[0] ?? null;

  // Whole weeks (Monday first) up to this one, for the activity calendar.
  const weeks = 53; // a year, plus the week in course
  const monday = addDays(today, -((new Date(today).getDay() + 6) % 7));
  const activity: ActivityDay[][] = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(monday, (w - weeks + 1) * 7 + d);
      const counts = byDay.get(day);
      return { day, reviews: day > today ? -1 : counts ? counts[0] + counts[1] : 0 };
    }),
  );
  const activeDays = activity.flat().filter((d) => d.reviews > 0).length;

  return {
    today: todayCounts ? todayCounts[0] + todayCounts[1] : 0,
    rate,
    streak,
    reviewDays,
    upcomingDays,
    nextDue,
    activity,
    activeDays,
  };
}

export type Derived = ReturnType<typeof derive>;
