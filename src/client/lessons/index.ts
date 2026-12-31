import { isReady, type ReadyLesson } from '../../shared/lessons';
import type { Route } from '../lib/router';
import { abilities } from './abilities';
import { cafe } from './cafe';
import { childhood } from './childhood';
import { directions } from './directions';
import { doctor } from './doctor';
import { family } from './family';
import { groceries } from './groceries';
import { home } from './home';
import { hotel } from './hotel';
import { introduce } from './introduce';
import { job } from './job';
import { lost } from './lost';
import { now } from './now';
import { numbers } from './numbers';
import { people } from './people';
import { phone } from './phone';
import { plans } from './plans';
import { repair } from './repair';
import { restaurant } from './restaurant';
import { routine } from './routine';
import { shopping } from './shopping';
import { sightseeing } from './sightseeing';
import { tastes } from './tastes';
import { trip } from './trip';
import { weekend } from './weekend';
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
  weekend,
  restaurant,
  shopping,
  plans,
  phone,
  doctor,
  childhood,
  trip,
  sightseeing,
  lost,
  people,
  job,
  hotel,
};
export const isLesson = (route: Route): route is ReadyLesson => isReady(route);
