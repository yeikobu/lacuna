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

/** Tolerates how a secret tends to get typed: surrounding spaces or quotes, any capitalisation. */
export function normaliseEmail(value: string): string {
  return value.trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase();
}
