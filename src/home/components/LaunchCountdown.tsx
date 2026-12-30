"use client";

import {
  formatHomepageCountdownUnit,
  getHomepageLaunchCountdown,
} from "../launchState";

type LaunchCountdownProps = {
  remainingMs: number | null;
};

export default function LaunchCountdown({ remainingMs }: LaunchCountdownProps) {
  const isReady = remainingMs !== null;
  const countdown = getHomepageLaunchCountdown(remainingMs ?? 0);
  const units = [
    {
      key: "days",
      label: "Days",
      value: isReady ? String(countdown.days) : "--",
    },
    {
      key: "hours",
      label: "Hours",
      value: isReady ? formatHomepageCountdownUnit(countdown.hours) : "--",
    },
    {
      key: "minutes",
      label: "Minutes",
      value: isReady ? formatHomepageCountdownUnit(countdown.minutes) : "--",
    },
    {
      key: "seconds",
      label: "Seconds",
      value: isReady ? formatHomepageCountdownUnit(countdown.seconds) : "--",
    },
  ] as const;

  const accessibleLabel = isReady
    ? `Countdown to launch: ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`
    : "Launch countdown loading";

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={accessibleLabel}
      className="mx-auto grid w-full grid-cols-4 gap-1.5 sm:gap-2.5 lg:gap-2"
    >
      {units.map((unit) => (
        <div
          key={unit.key}
          className="min-w-0 rounded-[10px] border border-white/10 bg-white/[0.055] px-1 py-2 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] sm:rounded-xl sm:px-2 sm:py-3.5"
        >
          <span
            key={unit.value}
            data-countdown-unit={unit.key}
            className="home-countdown-digit block text-[1.45rem] font-bold leading-none tracking-tight text-white tabular-nums sm:text-[2.1rem] md:text-[2.35rem]"
          >
            {unit.value}
          </span>
          <span className="mt-1 block whitespace-nowrap text-[0.5rem] font-bold uppercase leading-none tracking-[0.08em] text-accent sm:mt-1.5 sm:text-[0.625rem] sm:tracking-[0.16em]">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
