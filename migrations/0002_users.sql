-- Multi-user: a users table, and every word and review belongs to one user.
--
-- SQLite can't add a NOT NULL column with a foreign key to an existing table, so words and reviews are
-- rebuilt: create the new table, copy every row (ids kept), drop the old one, rename. Order matters:
-- reviews_new points at words_new, so dropping the old words table cascades into nothing.
--
-- Existing rows belong to the 'owner' user: the single-user deck from before. Signing in with Google
-- later links that user to a real account (task 2.5), so no data moves again.

PRAGMA defer_foreign_keys = true;

CREATE TABLE users (
  id TEXT PRIMARY KEY,                    -- random UUID; 'owner' for the pre-multi-user deck
  email TEXT UNIQUE,
  name TEXT,
  google_sub TEXT UNIQUE,                 -- Google account id, set on first Google sign-in
  created_at INTEGER NOT NULL
);

INSERT INTO users (id, created_at) VALUES ('owner', CAST(strftime('%s', 'now') AS INTEGER) * 1000);

CREATE TABLE words_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  term_key TEXT NOT NULL,                 -- lowercased, trimmed, single spaces: unique per user
  meaning TEXT NOT NULL,
  translation TEXT,
  example TEXT,
  context TEXT,
  kind TEXT,
  notes TEXT,
  srs TEXT NOT NULL,
  state INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER NOT NULL,
  suspended INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, term_key)
);

INSERT INTO words_new (id, user_id, term, term_key, meaning, translation, example, context, kind, notes,
                       srs, state, due_at, suspended, created_at, updated_at)
SELECT id, 'owner', term, term_key, meaning, translation, example, context, kind, notes,
       srs, state, due_at, suspended, created_at, updated_at
FROM words;

CREATE TABLE reviews_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words_new (id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  mode TEXT NOT NULL,
  note TEXT,
  reviewed_at INTEGER NOT NULL,
  revlog TEXT NOT NULL
);

INSERT INTO reviews_new (id, user_id, word_id, rating, mode, note, reviewed_at, revlog)
SELECT id, 'owner', word_id, rating, mode, note, reviewed_at, revlog
FROM reviews;

DROP TABLE reviews;
DROP TABLE words;
ALTER TABLE words_new RENAME TO words;      -- also rewrites reviews_new's reference to words
ALTER TABLE reviews_new RENAME TO reviews;

CREATE INDEX words_due ON words (user_id, suspended, state, due_at);
CREATE INDEX words_created ON words (user_id, created_at);
CREATE INDEX reviews_word ON reviews (word_id);
CREATE INDEX reviews_user_time ON reviews (user_id, reviewed_at);
