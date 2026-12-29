// Figures for Inicio and Progreso, bucketed into the viewer's own days.

import type { StatsResponse } from '../../shared/types';
import type { Column } from '../components/ColumnChart';
import { addDays, DAY, startOfDay } from './days';

/** What to say to Claude to start practising: a practice conversation opens with get_practice_words. */
export const PRACTICE_PHRASE = "Let's practise my Lacuna words.";

/** Asks the assistant for a few words by name (the ones that resist, in Progreso). */
export const practiseThese = (terms: string[]) => `Let's practise these words from Lacuna: ${terms.join(', ')}.`;

export interface ActivityDay {
  day: number;
  /** -1 for a day still to come. */
  reviews: number;
  lessons: number;
}

export function derive({ now, reviews, upcoming, lessons }: StatsResponse) {
  const today = startOfDay(now);
  const byDay = new Map<number, [ok: number, fail: number]>();
  for (const { t, r } of reviews) {
    const k = startOfDay(t);
    const e = byDay.get(k) ?? [0, 0];
    e[r > 1 ? 0 : 1]++;
    byDay.set(k, e);
  }

  const lessonsByDay = new Map<number, number>();
  for (const t of lessons) {
    const k = startOfDay(t);
    lessonsByDay.set(k, (lessonsByDay.get(k) ?? 0) + 1);
  }
  /** A day counts with a word reviewed or a lesson practised. */
  const practised = (day: number) => byDay.has(day) || lessonsByDay.has(day);
  const activityOf = (day: number): ActivityDay => {
    const counts = byDay.get(day);
    return { day, reviews: counts ? counts[0] + counts[1] : 0, lessons: lessonsByDay.get(day) ?? 0 };
  };

  const recent = reviews.filter((x) => x.t >= now - 30 * DAY);
  const rate = recent.length ? Math.round((100 * recent.filter((x) => x.r > 1).length) / recent.length) : null;

  // Consecutive days practised, ending today (or yesterday if nothing yet today).
  let streak = 0;
  for (let d = practised(today) ? today : addDays(today, -1); practised(d); d = addDays(d, -1)) streak++;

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

  // The last seven days, today last.
  const week = Array.from({ length: 7 }, (_, i) => activityOf(addDays(today, i - 6)));

  // Whole weeks (Monday first) up to this one, for the activity calendar: since the first practice, at least
  // twelve so that it reads as a calendar, and at most a year plus the week in course.
  const mondayOf = (day: number) => addDays(day, -((new Date(day).getDay() + 6) % 7));
  const monday = mondayOf(today);
  const days = [...byDay.keys(), ...lessonsByDay.keys()];
  const first = days.length ? mondayOf(Math.min(...days)) : monday;
  const weeks = Math.min(53, Math.max(12, Math.round((monday - first) / (7 * DAY)) + 1));
  const activity: ActivityDay[][] = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(monday, (w - weeks + 1) * 7 + d);
      return day > today ? { day, reviews: -1, lessons: 0 } : activityOf(day);
    }),
  );
  const activeDays = activity.flat().filter((d) => practised(d.day)).length;

  return {
    today: activityOf(today),
    rate,
    streak,
    reviewDays,
    upcomingDays,
    nextDue,
    week,
    activity,
    activeDays,
  };
}

export type Derived = ReturnType<typeof derive>;
