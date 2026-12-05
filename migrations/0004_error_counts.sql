-- Server errors per minute (task 5.4), for the alert email: only a count, nothing about the requests or who
-- made them. The scheduled check keeps the last 7 days (src/worker/alerts.ts).

CREATE TABLE error_counts (
  minute INTEGER PRIMARY KEY,             -- epoch minutes (ms / 60000)
  errors INTEGER NOT NULL
);
