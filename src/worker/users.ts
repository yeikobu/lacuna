import {
  LEVELS,
  NATIVE_LANGUAGES,
  NEW_PER_DAY,
  TARGET_LANGUAGES,
  type SettingsInput,
  type UserSettings,
} from '../shared/types';
import { asUserId, OWNER_ID, type UserId } from './deck';
import type { GoogleIdentity } from './google';

export interface UserRow {
  id: string;
  email: string | null;
  name: string | null;
  google_sub: string | null;
  created_at: number;
}

export async function getUser(db: D1Database, id: UserId): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();
}

/**
 * The Lacuna user for a Google account, created on first sign-in.
 *
 * 1. A returning account is found by its Google id (`sub`), which never changes; email and name are refreshed.
 * 2. The first time the owner's email signs in, it claims the 'owner' user and with it the deck from before
 *    multi-user (migrations/0002_users.sql). Only once: after that, 'owner' has a Google id like anyone else.
 * 3. Anyone else gets a new user.
 */
export async function userForGoogle(
  db: D1Database,
  identity: GoogleIdentity,
  ownerEmail: string | undefined,
): Promise<UserId> {
  const now = Date.now();
  const existing = await db
    .prepare('UPDATE users SET email = ?, name = ? WHERE google_sub = ? RETURNING id')
    .bind(identity.email, identity.name, identity.sub)
    .first<{ id: string }>();
  if (existing) return asUserId(existing.id);

  if (ownerEmail && identity.email === normaliseEmail(ownerEmail)) {
    const claimed = await db
      .prepare('UPDATE users SET google_sub = ?, email = ?, name = ? WHERE id = ? AND google_sub IS NULL RETURNING id')
      .bind(identity.sub, identity.email, identity.name, OWNER_ID)
      .first<{ id: string }>();
    if (claimed) return asUserId(claimed.id);
  }

  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO users (id, email, name, google_sub, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, identity.email, identity.name, identity.sub, now)
    .run();
  return asUserId(id);
}

/**
 * The owner password signs in the 'owner' user. If that account was deleted (task 5.1), signing in with the
 * password starts it again, empty, instead of signing in to a user that no longer exists.
 */
export async function ensureOwner(db: D1Database): Promise<UserId> {
  await db.prepare('INSERT OR IGNORE INTO users (id, created_at) VALUES (?, ?)').bind(OWNER_ID, Date.now()).run();
  return OWNER_ID;
}

/** The administrator: the owner account, the one OWNER_EMAIL claims (task 5.4: the usage panel). */
export const isAdmin = (user: Pick<UserRow, 'id'>) => user.id === OWNER_ID;

/** Tolerates how a secret tends to get typed: surrounding spaces or quotes, any capitalisation. */
export function normaliseEmail(value: string): string {
  return value.trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase();
}

// ---------------------------------------------------------------------------------------------
// Settings (task 4.1)



interface SettingsRow {
  native_language: string | null;
  target_language: string;
  level: string | null;
  new_per_day: number;
  settings_saved_at: number | null;
}

const includes = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);

/** Settings of one user, with anything unknown in the database read as "not chosen". */
export async function getSettings(db: D1Database, userId: UserId): Promise<{ settings: UserSettings; saved: boolean } | null> {
  const row = await db
    .prepare('SELECT native_language, target_language, level, new_per_day, settings_saved_at FROM users WHERE id = ?')
    .bind(userId)
    .first<SettingsRow>();
  if (!row) return null;
  return {
    settings: {
      nativeLanguage: includes(NATIVE_LANGUAGES, row.native_language) ? row.native_language : null,
      targetLanguage: includes(TARGET_LANGUAGES, row.target_language) ? row.target_language : 'en',
      level: includes(LEVELS, row.level) ? row.level : null,
      newPerDay: row.new_per_day,
    },
    saved: row.settings_saved_at !== null,
  };
}

/** Checks a settings payload from the dashboard; returns an error message, or the clean input. */
export function parseSettings(body: unknown): SettingsInput | string {
  const input = (body ?? {}) as Record<string, unknown>;
  if (!includes(NATIVE_LANGUAGES, input.nativeLanguage)) return 'nativeLanguage is not one of the offered languages';
  if (!includes(LEVELS, input.level)) return 'level must be beginner, intermediate or advanced';
  const n = input.newPerDay;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < NEW_PER_DAY.min || n > NEW_PER_DAY.max) {
    return `newPerDay must be a whole number from ${NEW_PER_DAY.min} to ${NEW_PER_DAY.max}`;
  }
  return { nativeLanguage: input.nativeLanguage, level: input.level, newPerDay: n };
}

export async function saveSettings(db: D1Database, userId: UserId, input: SettingsInput): Promise<void> {
  await db
    .prepare('UPDATE users SET native_language = ?, level = ?, new_per_day = ?, settings_saved_at = ? WHERE id = ?')
    .bind(input.nativeLanguage, input.level, input.newPerDay, Date.now(), userId)
    .run();
}
