// The roadmap of Lecciones, from A1 to B2: which lessons there are, in order, and which can be opened. Shared
// by the app (which shows it) and the Worker (which serves their addresses and keeps how each one is going).
// Titles and goals are in the catalogues (`lessons.list`); grammar and words in src/client/lessons/roadmap.ts.

import type { Level } from './types';

export const ROADMAP = {
  A1: [
    'introduce', 'repair', 'numbers', 'family', 'routine', 'cafe',
    'groceries', 'home', 'directions', 'tastes', 'abilities', 'now',
  ],
  A2: [
    'weekend', 'restaurant', 'shopping', 'plans', 'phone', 'doctor',
    'childhood', 'trip', 'sightseeing', 'lost', 'people', 'job',
  ],
  B1: ['experiences', 'hotel', 'story', 'advice', 'opinion', 'interview'],
  B2: ['negotiate', 'news', 'guesses', 'regrets', 'presentation', 'debate'],
} as const;

export type LessonLevel = keyof typeof ROADMAP;
export type LessonId = (typeof ROADMAP)[LessonLevel][number];
export const LESSON_LEVELS = Object.keys(ROADMAP) as LessonLevel[];

/** The lessons already written: their address under /app/lecciones/ and how many goals their mission has. */
export const READY = {
  introduce: { slug: 'presentarte', goals: 4 },
  repair: { slug: 'pedir-ayuda-cuando-no-entiendes', goals: 4 },
  numbers: { slug: 'entender-numeros-precios-y-horas', goals: 4 },
  family: { slug: 'hablar-de-tu-familia', goals: 4 },
  routine: { slug: 'contar-tu-dia-a-dia', goals: 4 },
  cafe: { slug: 'pedir-en-una-cafeteria', goals: 4 },
  groceries: { slug: 'hacer-la-compra', goals: 4 },
  home: { slug: 'describir-tu-casa', goals: 4 },
  directions: { slug: 'preguntar-como-llegar', goals: 4 },
  tastes: { slug: 'hablar-de-lo-que-te-gusta', goals: 4 },
  abilities: { slug: 'decir-que-sabes-hacer', goals: 4 },
  now: { slug: 'contar-que-estas-haciendo', goals: 4 },
  weekend: { slug: 'contar-tu-fin-de-semana', goals: 4 },
  restaurant: { slug: 'cenar-en-un-restaurante', goals: 4 },
  shopping: { slug: 'comprar-ropa', goals: 4 },
  plans: { slug: 'quedar-con-alguien', goals: 4 },
  phone: { slug: 'llamar-por-telefono', goals: 4 },
  doctor: { slug: 'explicar-que-te-duele', goals: 4 },
  childhood: { slug: 'contar-como-era-tu-infancia', goals: 4 },
  trip: { slug: 'resolver-un-viaje-en-tren', goals: 4 },
  sightseeing: { slug: 'hacer-turismo', goals: 4 },
  lost: { slug: 'recuperar-algo-perdido', goals: 4 },
  people: { slug: 'describir-a-tu-gente', goals: 4 },
  job: { slug: 'tu-primer-dia-de-trabajo', goals: 4 },
  hotel: { slug: 'quejarte-en-un-hotel', goals: 4 },
} as const satisfies Partial<Record<LessonId, { slug: string; goals: number }>>;

export type ReadyLesson = keyof typeof READY;
export const READY_LESSONS = Object.keys(READY) as [ReadyLesson, ...ReadyLesson[]];
export const isReady = (id: string): id is ReadyLesson => Object.hasOwn(READY, id);

export const levelOf = (id: LessonId): LessonLevel =>
  LESSON_LEVELS.find((level) => (ROADMAP[level] as readonly string[]).includes(id))!;

/** Where someone who has not started any lesson begins, by the level of their settings. */
const START: Record<Level, LessonLevel> = { beginner: 'A1', intermediate: 'B1', advanced: 'B2' };

/**
 * The lesson to go on with: the last one left halfway; or else the next one after the last they started; or else,
 * for someone starting, the first of their level. Null when every written lesson is passed. `progress` comes in
 * the order the lessons were started; `except` is the one on screen.
 */
export function nextLesson(progress: LessonProgress[], level: Level | null, except?: ReadyLesson): ReadyLesson | null {
  const written = LESSON_LEVELS.flatMap((l) => [...ROADMAP[l]]).filter(isReady);
  const passed = new Set(progress.filter((l) => l.status === 'passed').map((l) => l.lesson));
  const open = (id: ReadyLesson) => id !== except && !passed.has(id);
  const halfway = progress.findLast((l) => open(l.lesson));
  if (halfway) return halfway.lesson;
  const last = except ?? progress.at(-1)?.lesson;
  const from = last
    ? written.indexOf(last) + 1
    : written.findIndex((id) => LESSON_LEVELS.indexOf(levelOf(id)) >= LESSON_LEVELS.indexOf(START[level ?? 'beginner']));
  const at = Math.max(from, 0);
  return [...written.slice(at), ...written.slice(0, at)].find(open) ?? null;
}

/** Not started has no record. `retry`: practised, with goals still missing. */
export type LessonStatus = 'studying' | 'retry' | 'passed';

export interface LessonProgress {
  lesson: ReadyLesson;
  status: LessonStatus;
  /** Goals met in the best attempt the assistant recorded; null when there is none. */
  goalsMet: number | null;
  attempts: number;
}
