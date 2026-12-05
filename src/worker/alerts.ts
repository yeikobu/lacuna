// Alerts by email when server errors go up (task 5.4). Cloudflare's error-rate notifications are for
// Enterprise plans, so the Worker counts its own: every response of 500 or more, and every uncaught
// exception, adds one to the current minute. Every 10 minutes the scheduled check sums the last 10 and, past
// the threshold, emails the administrator, at most once an hour. Only counts are kept, for 7 days.

const MINUTE = 60_000;
const WINDOW_MINUTES = 10;
const KEEP_MINUTES = 7 * 24 * 60;
/** One email an hour at most, however long the trouble lasts. */
const QUIET_MS = 60 * MINUTE;
const LAST_ALERT_KEY = 'alerts:last-sent';

export const DEFAULT_ALERT_ERRORS = 10;

/** Adds one error to the current minute. Never throws: counting must not break the request it counts. */
export async function recordError(db: D1Database, now = Date.now()): Promise<void> {
  try {
    await db
      .prepare('INSERT INTO error_counts (minute, errors) VALUES (?, 1) ON CONFLICT (minute) DO UPDATE SET errors = errors + 1')
      .bind(Math.floor(now / MINUTE))
      .run();
  } catch (error) {
    console.error('Could not count an error:', error);
  }
}

export type SendAlert = (subject: string, text: string) => Promise<void>;

export interface AlertCheck {
  db: D1Database;
  kv: KVNamespace;
  send: SendAlert;
  /** Errors in 10 minutes that trigger an email (ALERT_ERRORS in wrangler.jsonc). */
  threshold: number;
  /** Where this Worker answers, for the email: "lacuna-app.com" or "staging.lacuna-app.com". */
  site: string;
  now?: number;
}

/** Sums the last 10 minutes, emails if past the threshold (and quiet for an hour), and drops old counts. */
export async function checkErrors({ db, kv, send, threshold, site, now = Date.now() }: AlertCheck) {
  const minute = Math.floor(now / MINUTE);
  const [recent] = await db.batch([
    db.prepare('SELECT COALESCE(SUM(errors), 0) AS errors FROM error_counts WHERE minute > ?').bind(minute - WINDOW_MINUTES),
    db.prepare('DELETE FROM error_counts WHERE minute <= ?').bind(minute - KEEP_MINUTES),
  ]);
  const errors = (recent?.results[0] as { errors: number } | undefined)?.errors ?? 0;
  if (errors < threshold) return { errors, sent: false };

  const last = Number(await kv.get(LAST_ALERT_KEY));
  if (last && now - last < QUIET_MS) return { errors, sent: false };

  await send(
    `Lacuna: ${errors} server errors in ${WINDOW_MINUTES} minutes on ${site}`,
    [
      `${site} answered ${errors} requests with a server error (500 or more) in the last ${WINDOW_MINUTES} minutes.`,
      `The alert goes off at ${threshold}. You'll get at most one of these an hour.`,
      '',
      'What failed and why is in the Worker logs (kept 7 days):',
      'https://dash.cloudflare.com → Workers & Pages → lacuna → Observability',
    ].join('\n'),
  );
  await kv.put(LAST_ALERT_KEY, String(now));
  return { errors, sent: true };
}
