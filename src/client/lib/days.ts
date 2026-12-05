// Day arithmetic in the viewer's own timezone.

export const DAY = 86_400_000;

export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The local day `offset` days from `day` (DST-safe: steps from midday). */
export function addDays(day: number, offset: number): number {
  return startOfDay(day + offset * DAY + DAY / 2);
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
