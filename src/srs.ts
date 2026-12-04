import { DefaultScheduler, Rating } from 'ts-fsrs';

const createScheduler = () => DefaultScheduler({ version: 'FSRS-7', desiredRetention: 0.9, enableFuzz: true });
type Scheduler = Awaited<ReturnType<typeof createScheduler>>;
export type SrsCard = ReturnType<Scheduler['review']>['card'];

export const STATE_NAMES = ['new', 'learning', 'review', 'relearning'] as const;
export const RATINGS = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy } as const;
export type RatingValue = keyof typeof RATINGS;

let schedulerPromise: Promise<Scheduler> | undefined;

/** One FSRS-7 scheduler per isolate, 90% target retention, fuzz so words added together drift apart. */
export function scheduler(): Promise<Scheduler> {
  schedulerPromise ??= createScheduler();
  return schedulerPromise;
}

const DATE_FIELDS = new Set(['dueAt', 'lastReviewAt', 'reviewTime']);

/** ts-fsrs needs real Date objects; the database stores the card as JSON. */
export function parseCard(json: string): SrsCard {
  return JSON.parse(json, (key, value) =>
    DATE_FIELDS.has(key) && typeof value === 'string' ? new Date(value) : value,
  ) as SrsCard;
}

export async function newCard(now: Date): Promise<SrsCard> {
  return (await scheduler()).newCard({ now });
}

export async function reviewCard(card: SrsCard, rating: RatingValue, now: Date) {
  return (await scheduler()).review({ card, grade: RATINGS[rating], now });
}

/** "in 10 minutes", "in 4 days": what Claude can say out loud. */
export function humanInterval(from: Date, to: Date): string {
  const minutes = Math.max(0, Math.round((to.getTime() - from.getTime()) / 60_000));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `in ${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} hour${hours === 1 ? '' : 's'}`;
  const days = Math.round(hours / 24);
  if (days < 60) return `in ${days} day${days === 1 ? '' : 's'}`;
  const months = Math.round(days / 30);
  return `in ${months} month${months === 1 ? '' : 's'}`;
}
