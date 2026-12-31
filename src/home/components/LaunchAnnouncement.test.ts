// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return {
    default: function MockLink({
      href,
      children,
      ...rest
    }: {
      href?: string | { pathname?: string };
      children?: ReactNode;
    } & Record<string, unknown>) {
      return createElement(
        "a",
        {
          href: typeof href === "string" ? href : (href?.pathname ?? "#"),
          ...rest,
        },
        children,
      );
    },
  };
});

import LaunchAnnouncement from "./LaunchAnnouncement";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderAnnouncement(remainingMs: number | null) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(LaunchAnnouncement, { remainingMs }));
  });
}

function countdownValue(unit: string): string | null {
  return (
    container!.querySelector(`[data-countdown-unit="${unit}"]`)?.textContent ?? null
  );
}

beforeEach(() => {
  container = null;
  root = null;
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  vi.clearAllMocks();
});

describe("homepage LaunchAnnouncement", () => {
  it("renders the redesigned launch heading, dates, approved promotion wording, cutoff, and promotion period", () => {
    renderAnnouncement(93_784_000);

    const section = container!.querySelector("section#waitlist-launch");
    const heading = container!.querySelector<HTMLHeadingElement>(
      "#waitlist-launch-heading",
    );
    expect(section).toBeTruthy();
    expect(section?.getAttribute("aria-labelledby")).toBe("waitlist-launch-heading");
    expect(heading?.tagName).toBe("H2");
    expect(heading?.textContent).toContain("Something better is arriving.");

    const text = container!.textContent ?? "";
    expect(text).toContain("We're launching January 13, 2027");
    expect(text).toContain("DOOT — WAITLIST LAUNCH 2027");
    expect(text).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(text).toContain(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(text).not.toContain("5% OFF platform fees");
    expect(text).not.toContain("5% discount on the platform fees");
    expect(text).not.toContain("on eligible bookings");
    expect(text).not.toContain("not a discount on the entire booking amount");
    expect(text).toContain("January 13, 2027 through April 12, 2027 inclusive IST");
    expect(text).toContain("January 12, 2027");
    expect(text).toContain(
      "Joining the waitlist does not guarantee promotional eligibility.",
    );
    expect(text).toContain("Doot's backend determines eligibility");
    expect(text).toContain("published cutoff");
    expect(text).not.toContain("January 13, 2027, 00:00:00.000 IST");
    expect(text).not.toContain("00:00:00");
    expect(text).not.toContain("23:59:59");
    expect(text).not.toContain("2027-01-13T00:00:00");
  });

  it("renders the live countdown units with zero-padded hours, minutes, and seconds", () => {
    renderAnnouncement(93_784_000);

    const timer = container!.querySelector('[role="timer"]');
    expect(timer).toBeTruthy();
    expect(timer?.getAttribute("aria-label")).toContain(
      "1 days, 2 hours, 3 minutes, 4 seconds",
    );
    expect(countdownValue("days")).toBe("1");
    expect(countdownValue("hours")).toBe("02");
    expect(countdownValue("minutes")).toBe("03");
    expect(countdownValue("seconds")).toBe("04");
    expect(container!.textContent).toContain("Days");
    expect(container!.textContent).toContain("Hours");
    expect(container!.textContent).toContain("Minutes");
    expect(container!.textContent).toContain("Seconds");
  });

  it("renders safe placeholders while the client clock is not ready", () => {
    renderAnnouncement(null);

    const timer = container!.querySelector('[role="timer"]');
    expect(timer?.getAttribute("aria-label")).toBe("Launch countdown loading");
    expect(countdownValue("days")).toBe("--");
    expect(countdownValue("hours")).toBe("--");
    expect(countdownValue("minutes")).toBe("--");
    expect(countdownValue("seconds")).toBe("--");
  });

  it("clamps negative countdown values to zero without unsafe output", () => {
    renderAnnouncement(-5_000);

    expect(countdownValue("days")).toBe("0");
    expect(countdownValue("hours")).toBe("00");
    expect(countdownValue("minutes")).toBe("00");
    expect(countdownValue("seconds")).toBe("00");
  });

  it("renders an accessible Join the Waitlist link to /waitlist and no duplicate form", () => {
    renderAnnouncement(0);

    const links = [...container!.querySelectorAll<HTMLAnchorElement>("a")];
    expect(links).toHaveLength(1);
    const cta = links[0]!;
    expect(cta.getAttribute("href")).toBe("/waitlist");
    expect(cta.textContent?.replace(/\s+/g, " ").trim()).toBe("Join the Waitlist");
    expect(cta.className).toContain("home-cta");
    expect(cta.className).not.toContain("opacity-0");
    expect(cta.className).not.toContain("invisible");
    expect(container!.querySelector("form")).toBeNull();
    expect(container!.querySelector("input")).toBeNull();
  });
});
