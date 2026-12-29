// Your data and your account (task 5.1, GDPR articles 15, 17 and 20): download everything Lacuna keeps
// about you as one JSON file, or delete the account with all of it, Claude's access included.

import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { Deck, type UserId } from './deck';
import { STATE_NAMES } from './srs';

type Grants = Pick<OAuthHelpers, 'listUserGrants'>;
type Revoker = Pick<OAuthHelpers, 'listUserGrants' | 'revokeGrant'>;

interface UserRecord {
  id: string;
  email: string | null;
  name: string | null;
  google_sub: string | null;
  created_at: number;
  native_language: string | null;
  target_language: string;
  level: string | null;
  new_per_day: number;
  settings_saved_at: number | null;
}

const iso = (ms: number | null | undefined) => (ms ? new Date(ms).toISOString() : null);
/** Grants carry Unix seconds, the rest of Lacuna milliseconds. */
const grantTime = (t: number) => iso(t < 1e12 ? t * 1000 : t);

function parsed(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return json;
  }
}

/** Every grant of this user, across pages. */
async function allGrants(oauth: Grants, userId: UserId) {
  const grants = [];
  let cursor: string | undefined;
  do {
    const page = await oauth.listUserGrants(userId, { limit: 1000, ...(cursor ? { cursor } : {}) });
    grants.push(...page.items);
    cursor = page.cursor;
  } while (cursor);
  return grants;
}

/**
 * Everything stored about one user: the account and its settings, every word with its scheduling state,
 * every review, the lessons, and the apps connected to the deck. Field names are English and dates are ISO 8601, so
 * the file reads the same whatever the interface language. Null when the user does not exist.
 */
export async function accountExport(db: D1Database, userId: UserId, oauth: Grants | undefined) {
  const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<UserRecord>();
  if (!user) return null;
  const deck = new Deck(db, userId);
  const [{ words, reviews }, lessons, practices] = await Promise.all([
    deck.exportAll(),
    deck.lessons.rows(),
    deck.lessons.practices(),
  ]);
  const grants = oauth ? await allGrants(oauth, userId).catch(() => null) : [];
  const terms = new Map(words.map((w) => [w.id, w.term]));

  return {
    about: 'Everything Lacuna keeps about you. https://lacuna-app.com',
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      name: user.name,
      googleAccountId: user.google_sub,
      createdAt: iso(user.created_at),
    },
    settings: {
      nativeLanguage: user.native_language,
      targetLanguage: user.target_language,
      level: user.level,
      newWordsPerDay: user.new_per_day,
      savedAt: iso(user.settings_saved_at),
    },
    words: words.map((w) => ({
      id: w.id,
      term: w.term,
      kind: w.kind,
      meaning: w.meaning,
      translation: w.translation,
      example: w.example,
      context: w.context,
      notes: w.notes,
      state: STATE_NAMES[w.state] ?? String(w.state),
      paused: w.suspended === 1,
      dueAt: iso(w.due_at),
      createdAt: iso(w.created_at),
      updatedAt: iso(w.updated_at),
      scheduling: parsed(w.srs),
    })),
    reviews: reviews.map((r) => ({
      id: r.id,
      wordId: r.word_id,
      term: terms.get(r.word_id) ?? null,
      rating: r.rating,
      mode: r.mode,
      note: r.note,
      reviewedAt: iso(r.reviewed_at),
      log: parsed(r.revlog),
    })),
    lessons: lessons.map((l) => ({
      lesson: l.lesson,
      status: l.status,
      goalsMet: l.goals_met,
      attempts: l.attempts,
      startedAt: iso(l.started_at),
      passedAt: iso(l.passed_at),
      updatedAt: iso(l.updated_at),
      practices: practices
        .filter((p) => p.lesson === l.lesson)
        .map((p) => ({ goalsMet: p.goals_met, practisedAt: iso(p.practised_at) })),
    })),
    // Apps (Claude) allowed to read and change the deck; null if they could not be listed just now.
    connections:
      grants?.map((g) => ({ client: g.clientId, scope: g.scope, connectedAt: grantTime(g.createdAt) })) ?? null,
  };
}

/**
 * Deletes a user for good: first every Claude connection (its tokens stop working at once), then, in one
 * batch, the lessons, the reviews, the words and the user. If revoking fails nothing is deleted, so it can be tried
 * again. The signed session cookie can't be recalled, but it no longer finds a user: /api/me answers 401
 * and the MCP endpoint refuses tokens of a user that does not exist (src/worker/index.ts).
 */
export async function deleteAccount(db: D1Database, userId: UserId, oauth: Revoker | undefined): Promise<void> {
  if (oauth) {
    for (const grant of await allGrants(oauth, userId)) await oauth.revokeGrant(grant.id, userId);
  }
  await db.batch([
    ...new Deck(db, userId).lessons.deleteAllStatements(),
    ...new Deck(db, userId).deleteAllStatements(),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
}
