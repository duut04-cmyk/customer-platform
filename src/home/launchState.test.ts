// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HOMEPAGE_LAUNCH_AT_ISO,
  HOMEPAGE_LAUNCH_AT_MS,
  HOMEPAGE_LAUNCH_DATE_LABEL,
  formatHomepageCountdownUnit,
  getHomepageLaunchCountdown,
  getHomepageLaunchRemainingMs,
  isAtOrAfterHomepageLaunch,
  useHomepageLaunchState,
  type HomepageLaunchState,
} from "./launchState";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function HookProbe({ onState }: { onState: (state: HomepageLaunchState) => void }) {
  const state = useHomepageLaunchState();
  onState(state);
  return createElement(
    "div",
    { "data-post-launch": String(state.isPostLaunch) },
    state.remainingMs === null ? "loading" : String(state.remainingMs),
  );
}

function renderLaunchState() {
  let latest: HomepageLaunchState | null = null;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(
      createElement(HookProbe, {
        onState: (state) => {
          latest = state;
        },
      }),
    );
  });
  return {
    get latest(): HomepageLaunchState {
      if (!latest) throw new Error("Hook state was not captured");
      return latest;
    },
    unmount() {
      if (root) {
        act(() => root!.unmount());
        root = null;
      }
    },
  };
}

const originalVisibilityState = Object.getOwnPropertyDescriptor(
  document,
  "visibilityState",
);

function setVisibilityState(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  if (originalVisibilityState) {
    Object.defineProperty(document, "visibilityState", originalVisibilityState);
  }
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("homepage launch timestamp and countdown helpers", () => {
  it("uses the exact authoritative IST launch instant and UTC equivalent", () => {
    expect(HOMEPAGE_LAUNCH_AT_ISO).toBe("2027-01-13T00:00:00+05:30");
    expect(new Date(HOMEPAGE_LAUNCH_AT_ISO).toISOString()).toBe(
      "2027-01-12T18:30:00.000Z",
    );
    expect(HOMEPAGE_LAUNCH_AT_MS).toBe(Date.parse("2027-01-12T18:30:00.000Z"));
    expect(HOMEPAGE_LAUNCH_DATE_LABEL).toBe("January 13, 2027");
  });

  it("transitions at or after launch and never before", () => {
    expect(isAtOrAfterHomepageLaunch(HOMEPAGE_LAUNCH_AT_MS - 1)).toBe(false);
    expect(isAtOrAfterHomepageLaunch(HOMEPAGE_LAUNCH_AT_MS)).toBe(true);
    expect(isAtOrAfterHomepageLaunch(HOMEPAGE_LAUNCH_AT_MS + 1)).toBe(true);
    expect(isAtOrAfterHomepageLaunch(Number.NaN)).toBe(false);
  });

  it("clamps remaining time and splits countdown values safely", () => {
    expect(getHomepageLaunchRemainingMs(HOMEPAGE_LAUNCH_AT_MS - 1_000)).toBe(1_000);
    expect(getHomepageLaunchRemainingMs(HOMEPAGE_LAUNCH_AT_MS)).toBe(0);
    expect(getHomepageLaunchRemainingMs(HOMEPAGE_LAUNCH_AT_MS + 10_000)).toBe(0);
    expect(getHomepageLaunchRemainingMs(Number.NaN)).toBe(0);

    const oneDayTwoHoursThreeMinutesFourSeconds = 93_784_000;
    expect(getHomepageLaunchCountdown(oneDayTwoHoursThreeMinutesFourSeconds)).toEqual({
      days: 1,
      hours: 2,
      minutes: 3,
      seconds: 4,
    });
    expect(formatHomepageCountdownUnit(2)).toBe("02");
    expect(formatHomepageCountdownUnit(3)).toBe("03");
    expect(formatHomepageCountdownUnit(4)).toBe("04");
    expect(formatHomepageCountdownUnit(0)).toBe("00");

    expect(getHomepageLaunchCountdown(1)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
    expect(getHomepageLaunchCountdown(0)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(getHomepageLaunchCountdown(-5_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
    expect(getHomepageLaunchCountdown(Number.NaN)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});

describe("useHomepageLaunchState", () => {
  it("updates each second before launch and transitions exactly at launch with one timer", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 2_000);
    const probe = renderLaunchState();

    expect(probe.latest).toMatchObject({
      isPostLaunch: false,
      remainingMs: 2_000,
    });
    expect(vi.getTimerCount()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(probe.latest).toMatchObject({
      isPostLaunch: false,
      remainingMs: 1_000,
    });
    expect(vi.getTimerCount()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(probe.latest).toMatchObject({
      isPostLaunch: true,
      remainingMs: 0,
    });
    expect(vi.getTimerCount()).toBe(0);
    probe.unmount();
  });

  it("transitions from one millisecond before launch to the post-launch state", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 1);
    const probe = renderLaunchState();
    expect(probe.latest.isPostLaunch).toBe(false);
    expect(probe.latest.remainingMs).toBe(1);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(probe.latest.isPostLaunch).toBe(true);
    expect(probe.latest.remainingMs).toBe(0);
  });

  it("recalculates from the current clock when a timer callback runs late", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 5_000);
    const probe = renderLaunchState();
    expect(probe.latest.isPostLaunch).toBe(false);

    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS + 10_000);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(probe.latest.isPostLaunch).toBe(true);
    expect(probe.latest.remainingMs).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("recalculates immediately when a hidden browser tab resumes after launch", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 5_000);
    const probe = renderLaunchState();
    expect(probe.latest.isPostLaunch).toBe(false);

    setVisibilityState("hidden");
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS + 5_000);
    setVisibilityState("hidden");
    expect(probe.latest.isPostLaunch).toBe(false);

    setVisibilityState("visible");
    expect(probe.latest.isPostLaunch).toBe(true);
    expect(probe.latest.remainingMs).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the scheduled timeout on unmount", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 60_000);
    const probe = renderLaunchState();
    expect(vi.getTimerCount()).toBe(1);

    probe.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("renders a deterministic pre-hydration shell before syncing to the live client clock", () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS + 5_000);
    const html = renderToStaticMarkup(
      createElement(HookProbe, { onState: () => undefined }),
    );
    expect(html).toContain('data-post-launch="false"');
    expect(html).toContain("loading");

    const probe = renderLaunchState();
    expect(probe.latest.isPostLaunch).toBe(true);
    expect(probe.latest.remainingMs).toBe(0);
  });
});
