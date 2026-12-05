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

export const fmtDay = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtShort = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "ahora", "en 10 min", "mañana", "en 4 días", "en 2 meses". */
export function relative(now: number, at: number): string {
  const minutes = Math.round((at - now) / 60_000);
  if (minutes <= 0) return 'ahora';
  if (minutes < 60) return `en ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `en ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 60) return days === 1 ? 'mañana' : `en ${days} días`;
  const months = Math.round(days / 30);
  return `en ${months} ${months === 1 ? 'mes' : 'meses'}`;
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "hoy", "ayer", "hace 3 días", or the date beyond a month. */
export function ago(now: number, at: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 31) return `hace ${days} días`;
  return fmtShort.format(at);
}
