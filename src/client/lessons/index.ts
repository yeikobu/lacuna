import { isReady, type ReadyLesson } from '../../shared/lessons';
import type { Route } from '../lib/router';
import { abilities } from './abilities';
import { cafe } from './cafe';
import { directions } from './directions';
import { family } from './family';
import { groceries } from './groceries';
import { home } from './home';
import { hotel } from './hotel';
import { introduce } from './introduce';
import { now } from './now';
import { numbers } from './numbers';
import { repair } from './repair';
import { routine } from './routine';
import { tastes } from './tastes';
import type { Lesson } from './types';

/** The content of every lesson that can be opened (READY in shared/lessons.ts), by its id, which is also its route. */
export const LESSONS: Record<ReadyLesson, Lesson> = {
  introduce,
  repair,
  numbers,
  family,
  routine,
  cafe,
  groceries,
  home,
  directions,
  tastes,
  abilities,
  now,
  hotel,
};
export const isLesson = (route: Route): route is ReadyLesson => isReady(route);
