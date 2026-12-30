"use client";

import { useEffect, useState } from "react";

/** Authoritative Waitlist Launch 2027 instant: January 13, 2027 00:00:00 IST. */
export const HOMEPAGE_LAUNCH_AT_ISO = "2027-01-13T00:00:00+05:30";
export const HOMEPAGE_LAUNCH_AT_MS = Date.parse(HOMEPAGE_LAUNCH_AT_ISO);
export const HOMEPAGE_LAUNCH_DATE_LABEL = "January 13, 2027";

export type HomepageLaunchCountdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export type HomepageLaunchState = {
  nowMs: number | null;
  isPostLaunch: boolean;
  remainingMs: number | null;
};

export function isAtOrAfterHomepageLaunch(nowMs: number): boolean {
  return Number.isFinite(nowMs) && nowMs >= HOMEPAGE_LAUNCH_AT_MS;
}

export function getHomepageLaunchRemainingMs(nowMs: number): number {
  if (!Number.isFinite(nowMs)) {
    return 0;
  }
  return Math.max(0, HOMEPAGE_LAUNCH_AT_MS - nowMs);
}

export function getHomepageLaunchCountdown(
  remainingMs: number,
): HomepageLaunchCountdown {
  const safeRemainingMs =
    Number.isFinite(remainingMs) && remainingMs > 0 ? remainingMs : 0;
  const totalSeconds = Math.ceil(safeRemainingMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const remainingAfterDays = totalSeconds % 86_400;
  const hours = Math.floor(remainingAfterDays / 3_600);
  const remainingAfterHours = remainingAfterDays % 3_600;
  const minutes = Math.floor(remainingAfterHours / 60);
  const seconds = remainingAfterHours % 60;

  return { days, hours, minutes, seconds };
}

export function formatHomepageCountdownUnit(value: number): string {
  return String(Math.max(0, Math.trunc(value))).padStart(2, "0");
}

/**
 * Single homepage clock source. The server and initial client hydration render
 * a deterministic pre-launch shell (`nowMs === null`); after mount, all updates
 * and launch transitions are recalculated from the live client clock.
 */
export function useHomepageLaunchState(): HomepageLaunchState {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    let timer: number | null = null;
    let disposed = false;

    const syncFromCurrentTime = () => {
      if (disposed) {
        return;
      }
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }

      const current = Date.now();
      setNowMs((previous) => (previous === current ? previous : current));

      if (!Number.isFinite(current) || current >= HOMEPAGE_LAUNCH_AT_MS) {
        return;
      }

      const remaining = HOMEPAGE_LAUNCH_AT_MS - current;
      timer = window.setTimeout(
        () => {
          timer = null;
          syncFromCurrentTime();
        },
        Math.max(1, Math.min(1_000, remaining)),
      );
    };

    const handleResume = () => {
      if (document.visibilityState === "hidden") {
        return;
      }
      syncFromCurrentTime();
    };

    syncFromCurrentTime();
    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);
    window.addEventListener("pageshow", handleResume);

    return () => {
      disposed = true;
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
      window.removeEventListener("pageshow", handleResume);
    };
  }, []);

  const remainingMs = nowMs === null ? null : getHomepageLaunchRemainingMs(nowMs);

  return {
    nowMs,
    remainingMs,
    isPostLaunch: nowMs !== null && isAtOrAfterHomepageLaunch(nowMs),
  };
}
