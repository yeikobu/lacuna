-- Each time a lesson was practised, as the assistant recorded it: the streak and the activity calendar count
-- these days as well as those with word reviews. lesson_progress keeps only the best attempt and how many.

CREATE TABLE lesson_practices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson TEXT NOT NULL,
  goals_met INTEGER NOT NULL,
  practised_at INTEGER NOT NULL           -- epoch ms
);
CREATE INDEX lesson_practices_user_time ON lesson_practices (user_id, practised_at);
