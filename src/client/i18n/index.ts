// The app's words in the interface language (task 4.7): `const t = useT()`, then t.home.dueTitle(3).

import type { Locale } from '../../shared/locale';
import { useLocale } from '../lib/locale';
import { en } from './en';
import { es, type Messages } from './es';

export type { Messages };

export const MESSAGES: Record<Locale, Messages> = { es, en };

export function useT(): Messages {
  return MESSAGES[useLocale()];
}
