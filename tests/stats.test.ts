// The figures of Inicio and Progreso, worked out in the browser from the reviews: the week, the streak and how
// far back the calendar goes.

import { describe, expect, it } from 'vitest';
import { derive, practiseThese } from '../src/client/lib/stats';
import type { StatsResponse } from '../src/shared/types';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 29, 13, 0).getTime(); // a Tuesday
const counts = { total: 0, new: 0, learning: 0, review: 0, suspended: 0, due_now: 0 };
const stats = (daysAgo: number[], lessonsAgo: number[] = []): StatsResponse => ({
  now: NOW,
  counts,
  reviews: daysAgo.map((d) => ({ t: NOW - d * DAY, r: 3 })),
  upcoming: [],
  hardest: [],
  lessons: lessonsAgo.map((d) => NOW - d * DAY),
});

describe('the week on Inicio', () => {
  it('is the last seven days, today last', () => {
    const { week, today, streak } = derive(stats([0, 0, 1, 3, 8]));
    expect(week.map((d) => d.reviews)).toEqual([0, 0, 0, 1, 0, 1, 2]);
    expect(new Date(week[6]!.day).getDate()).toBe(29);
    expect(today).toMatchObject({ reviews: 2, lessons: 0 });
    expect(streak).toBe(2);
  });
});

describe('lessons count as practice', () => {
  it('a day with only a lesson keeps the streak going', () => {
    expect(derive(stats([0, 2])).streak).toBe(1);
    expect(derive(stats([0, 2], [1])).streak).toBe(3);
    expect(derive(stats([], [0, 0, 1])).streak).toBe(2);
  });
  it('and fills the week and the calendar, without counting as word reviews', () => {
    const { today, week, activeDays, rate, activity } = derive(stats([3], [0, 100]));
    expect(today).toMatchObject({ reviews: 0, lessons: 1 });
    expect(week.filter((d) => d.reviews + d.lessons > 0)).toHaveLength(2);
    expect(activeDays).toBe(3);
    expect(activity).toHaveLength(16);
    expect(rate).toBe(100);
  });
});

describe('the calendar', () => {
  const weeks = (daysAgo: number[]) => derive(stats(daysAgo)).activity.length;
  it('starts with the first review, from twelve weeks to a year', () => {
    expect(weeks([])).toBe(12);
    expect(weeks([3])).toBe(12);
    expect(weeks([100])).toBe(16); // a Sunday: its week began on 14 September
    expect(weeks([400])).toBe(53);
  });
  it('shows the first review and today', () => {
    const { activity } = derive(stats([100, 0]));
    expect(activity[0]!.some((d) => d.reviews === 1)).toBe(true);
    expect(activity.at(-1)!.some((d) => d.reviews === 1)).toBe(true);
  });
});

it('asks for words by name', () => {
  expect(practiseThese(['put up with', 'figure out'])).toBe("Let's practise these words from Lacuna: put up with, figure out.");
});
