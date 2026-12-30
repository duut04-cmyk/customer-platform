import { describe, expect, it } from "vitest";
import {
  WAITLIST_RATE_LIMIT_FALLBACK_RETRY_AFTER_SECONDS,
  WAITLIST_RATE_LIMIT_MAX_RETRY_AFTER_SECONDS,
  resolveWaitlistRateLimitDelaySeconds,
} from "./waitlistRetry";

describe("waitlist rate-limit retry delay", () => {
  it("documents a bounded 60-second fallback and 3600-second supported maximum", () => {
    expect(WAITLIST_RATE_LIMIT_FALLBACK_RETRY_AFTER_SECONDS).toBe(60);
    expect(WAITLIST_RATE_LIMIT_MAX_RETRY_AFTER_SECONDS).toBe(3600);
  });

  it("preserves valid server-provided delays within the supported range", () => {
    expect(resolveWaitlistRateLimitDelaySeconds(1)).toBe(1);
    expect(resolveWaitlistRateLimitDelaySeconds(42)).toBe(42);
    expect(resolveWaitlistRateLimitDelaySeconds(3600)).toBe(3600);
    expect(resolveWaitlistRateLimitDelaySeconds(12.1)).toBe(13);
  });

  it.each([
    ["missing", undefined],
    ["NaN", Number.NaN],
    ["positive infinity", Number.POSITIVE_INFINITY],
    ["negative infinity", Number.NEGATIVE_INFINITY],
    ["zero", 0],
    ["negative", -10],
    ["above supported maximum", 3601],
    ["far above supported maximum", 999999],
  ])("uses the documented fallback for %s Retry-After values", (_label, value) => {
    expect(resolveWaitlistRateLimitDelaySeconds(value)).toBe(
      WAITLIST_RATE_LIMIT_FALLBACK_RETRY_AFTER_SECONDS,
    );
  });
});
