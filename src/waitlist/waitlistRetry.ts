/** Bound the countdown so a malformed/out-of-range Retry-After cannot disable submit indefinitely. */
export const WAITLIST_RATE_LIMIT_MAX_RETRY_AFTER_SECONDS = 3600;

/**
 * Conservative fallback when a 429 response omits Retry-After or sends an
 * unusable/out-of-range value. Prevents immediate retry loops without locking
 * the form indefinitely.
 */
export const WAITLIST_RATE_LIMIT_FALLBACK_RETRY_AFTER_SECONDS = 60;

/**
 * Resolves the countdown delay for a public waitlist 429 response.
 *
 * Valid server-provided delays are whole seconds in [1, 3600]. Missing,
 * malformed, zero, negative, or out-of-range values use the documented
 * 60-second fallback.
 */
export function resolveWaitlistRateLimitDelaySeconds(
  retryAfterSeconds: number | undefined,
): number {
  if (typeof retryAfterSeconds === "number" && Number.isFinite(retryAfterSeconds)) {
    const seconds = Math.ceil(retryAfterSeconds);
    if (seconds >= 1 && seconds <= WAITLIST_RATE_LIMIT_MAX_RETRY_AFTER_SECONDS) {
      return seconds;
    }
  }
  return WAITLIST_RATE_LIMIT_FALLBACK_RETRY_AFTER_SECONDS;
}
