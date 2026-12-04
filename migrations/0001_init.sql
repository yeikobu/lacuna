-- One row per word or expression to learn. Single-user database: no tenant column.
CREATE TABLE words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  term TEXT NOT NULL,
  term_key TEXT NOT NULL UNIQUE,          -- lowercased, trimmed, single spaces: used to avoid duplicates
  meaning TEXT NOT NULL,                  -- simple English definition
  translation TEXT,                       -- Spanish equivalent
  example TEXT,                           -- natural example sentence
  context TEXT,                           -- what the learner was trying to say when it came up
  kind TEXT,                              -- word | phrasal_verb | collocation | idiom | expression | grammar
  notes TEXT,                             -- pronunciation, register, common mistakes
  srs TEXT NOT NULL,                      -- ts-fsrs card state as JSON
  state INTEGER NOT NULL DEFAULT 0,       -- 0 new, 1 learning, 2 review, 3 relearning (copied from srs)
  due_at INTEGER NOT NULL,                -- epoch ms, copied from srs for indexing
  suspended INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX words_due ON words (suspended, state, due_at);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id INTEGER NOT NULL REFERENCES words (id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,                -- 1 again, 2 hard, 3 good, 4 easy
  mode TEXT NOT NULL,                     -- recognition | production
  note TEXT,
  reviewed_at INTEGER NOT NULL,
  revlog TEXT NOT NULL                    -- ts-fsrs review log as JSON
);
CREATE INDEX reviews_word ON reviews (word_id);
CREATE INDEX reviews_time ON reviews (reviewed_at);
