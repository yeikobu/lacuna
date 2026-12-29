-- How each user is doing in the lessons of Lecciones. No row: not started. The lessons themselves, their
-- levels and their goals are in the code (src/shared/lessons.ts); `lesson` is an id from there.

CREATE TABLE lesson_progress (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson TEXT NOT NULL,
  status TEXT NOT NULL,                   -- studying | retry (practised, goals missing) | passed
  goals_met INTEGER,                      -- best attempt recorded by the assistant; NULL until there is one
  attempts INTEGER NOT NULL DEFAULT 0,    -- how many the assistant has recorded
  started_at INTEGER NOT NULL,            -- epoch ms, like everywhere else
  passed_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, lesson)
);
