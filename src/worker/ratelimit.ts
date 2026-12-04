/** Where a password can be tried. Each has its own counter, so one can't lock out the other. */
export type AttemptScope = 'login' | 'authorize';

/** Seconds a client should wait after being limited; matches the limiter's 60 s period. */
export const RETRY_AFTER_SECONDS = 60;

/**
 * Counts one password attempt for the caller's IP and says whether it may go ahead.
 * Cloudflare sets CF-Connecting-IP on every request; local dev has none and shares one counter.
 */
export async function allowAttempt(limiter: RateLimit, request: Request, scope: AttemptScope): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const { success } = await limiter.limit({ key: `${scope}:${ip}` });
  return success;
}
