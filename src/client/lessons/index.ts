import { isReady, type ReadyLesson } from '../../shared/lessons';
import type { Route } from '../lib/router';
import { cafe } from './cafe';
import { directions } from './directions';
import { hotel } from './hotel';
import { introduce } from './introduce';
import { repair } from './repair';
import { routine } from './routine';
import { tastes } from './tastes';
import type { Lesson } from './types';

/** The content of every lesson that can be opened (READY in shared/lessons.ts), by its id, which is also its route. */
export const LESSONS: Record<ReadyLesson, Lesson> = { introduce, repair, routine, cafe, directions, tastes, hotel };
export const isLesson = (route: Route): route is ReadyLesson => isReady(route);
