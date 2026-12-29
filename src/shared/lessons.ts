// The roadmap of Lecciones, from A1 to B2: which lessons there are, in order, and which can be opened. Shared
// by the app (which shows it) and the Worker (which serves their addresses and keeps how each one is going).
// Titles and goals are in the catalogues (`lessons.list`); grammar and words in src/client/lessons/roadmap.ts.

export const ROADMAP = {
  A1: [
    'introduce', 'repair', 'numbers', 'family', 'routine', 'cafe',
    'groceries', 'home', 'directions', 'tastes', 'abilities', 'now',
  ],
  A2: ['weekend', 'shopping', 'plans', 'doctor', 'trip', 'people'],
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
  hotel: { slug: 'quejarte-en-un-hotel', goals: 4 },
} as const satisfies Partial<Record<LessonId, { slug: string; goals: number }>>;

export type ReadyLesson = keyof typeof READY;
export const READY_LESSONS = Object.keys(READY) as [ReadyLesson, ...ReadyLesson[]];
export const isReady = (id: string): id is ReadyLesson => Object.hasOwn(READY, id);

export const levelOf = (id: LessonId): LessonLevel =>
  LESSON_LEVELS.find((level) => (ROADMAP[level] as readonly string[]).includes(id))!;

/** Not started has no record. `retry`: practised, with goals still missing. */
export type LessonStatus = 'studying' | 'retry' | 'passed';

export interface LessonProgress {
  lesson: ReadyLesson;
  status: LessonStatus;
  /** Goals met in the best attempt the assistant recorded; null when there is none. */
  goalsMet: number | null;
  attempts: number;
}
