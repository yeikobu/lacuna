-- Per-user settings (task 4.1). NULLs mean "not chosen yet": the dashboard asks on first sign-in
-- (settings_saved_at stays NULL until then).

ALTER TABLE users ADD COLUMN native_language TEXT;                       -- BCP 47 code, e.g. 'es', 'pt'
ALTER TABLE users ADD COLUMN target_language TEXT NOT NULL DEFAULT 'en'; -- only English in 1.0
ALTER TABLE users ADD COLUMN level TEXT;                                 -- 'beginner' | 'intermediate' | 'advanced'
ALTER TABLE users ADD COLUMN new_per_day INTEGER NOT NULL DEFAULT 5;     -- new words introduced per 24 h
ALTER TABLE users ADD COLUMN settings_saved_at INTEGER;
