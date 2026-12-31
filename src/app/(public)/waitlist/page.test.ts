// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
    push: mocks.push,
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/waitlist",
}));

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

vi.mock("@/auth", () => ({
  AuthModal: () => null,
}));

vi.mock("@/api/waitlist", () => ({
  registerWaitlist: vi.fn(),
  WAITLIST_REGISTRATION_SOURCE: "WAITLIST_PAGE",
}));

import { HOMEPAGE_LAUNCH_AT_MS } from "@/home/launchState";
import { useAuthStore } from "@/stores/auth.store";
import WaitlistRoutePage, { metadata } from "./page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

async function renderWaitlistPage() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(WaitlistRoutePage));
    await Promise.resolve();
  });
}

function countdownValue(unit: string): string | null {
  return (
    container!.querySelector(`[data-countdown-unit="${unit}"]`)?.textContent ?? null
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse("2027-01-12T18:29:50.000Z"));
  mocks.replace.mockReset();
  mocks.push.mockReset();
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    isLoading: false,
    authError: null,
  });
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("Public waitlist route", () => {
  it("exports accurate page metadata and Open Graph/Twitter tags", () => {
    expect(metadata.title).toBe("Join the Waitlist | Doot");
    expect(metadata.description).toContain("January 13, 2027");
    expect(metadata.description).not.toContain("January 13, 2027, 00:00:00 IST");
    expect(metadata.description).not.toContain("23:59:59 IST");
    expect(metadata.description).not.toContain(".000");
    expect(metadata.description).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(metadata.description).toContain(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(metadata.description).not.toContain("5% OFF platform fees");
    expect(metadata.description).not.toContain("5% discount on the platform fees");
    expect(metadata.description).toContain(
      "January 13, 2027 through April 12, 2027 inclusive",
    );
    expect(metadata.description).toContain("January 12, 2027");

    const openGraph = metadata.openGraph as {
      title?: string;
      description?: string;
      type?: string;
      siteName?: string;
    };
    expect(openGraph.title).toContain("January 13, 2027");
    expect(openGraph.description).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(openGraph.type).toBe("website");
    expect(openGraph.siteName).toBe("Doot");

    const twitter = metadata.twitter as {
      card?: string;
      title?: string;
      description?: string;
    };
    expect(twitter.card).toBe("summary_large_image");
    expect(twitter.title).toContain("January 13, 2027");
    expect(twitter.description).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
  });

  it("renders the pre-launch launch hero, promotion panel, countdown, and registration form inside the public shell", async () => {
    await renderWaitlistPage();

    expect(container.querySelector("header")).toBeTruthy();
    expect(container.querySelector("footer")).toBeTruthy();
    expect(container.querySelectorAll('a[href="/waitlist"]').length).toBeGreaterThan(0);
    expect(mocks.replace).not.toHaveBeenCalled();

    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0]?.textContent).toContain("Be among the first to experience Doot.");

    const text = container.textContent ?? "";
    expect(text).toContain("Early waitlist registration");
    expect(text).toContain("Join the launch waitlist");
    expect(text).toContain("January 13, 2027");
    expect(text).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(text).toContain(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(text).not.toContain("5% OFF platform fees");
    expect(text).not.toContain("5% discount on the platform fees");
    expect(text).not.toContain("not a discount on the entire booking amount");
    expect(text).toContain("January 13, 2027 through April 12, 2027 inclusive");
    expect(text).toContain("January 12, 2027");
    expect(text).toContain("does not automatically guarantee");
    expect(text).toContain("Eligibility is determined by Doot");
    expect(text).toContain("What happens next");
    expect(text).toContain("Reserve your place.");
    expect(text).toContain("Join the Doot launch waitlist");
    expect(text).not.toContain("January 13, 2027, 00:00:00.000 IST");
    expect(text).not.toContain("00:00:00");
    expect(text).not.toContain("23:59:59");

    expect(container.querySelector('a[href="#register"]')).toBeNull();
    const promotion = container.querySelector("#launch-promotion");
    expect(promotion).toBeTruthy();
    expect(promotion?.textContent).toContain("Launching January 13, 2027");
    expect(promotion?.textContent).toContain("A launch exclusive");
    expect(
      container.querySelector("#register #waitlist-next-steps-heading"),
    ).toBeTruthy();
    expect(
      [...container.querySelectorAll("h2")].some((heading) =>
        heading.textContent?.includes("What happens next"),
      ),
    ).toBe(true);

    expect(container.querySelector("form")).toBeTruthy();
    expect(container.querySelector('input[name="name"]')).toBeTruthy();
    expect(container.querySelector('input[name="email"]')).toBeTruthy();
    const submit = container.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submit?.textContent).toContain("Join the Waitlist");
    expect(container.querySelectorAll('[role="timer"]')).toHaveLength(1);
    expect(countdownValue("days")).toBe("0");
    expect(countdownValue("hours")).toBe("00");
    expect(countdownValue("minutes")).toBe("00");
    expect(countdownValue("seconds")).toBe("10");
    expect(container.querySelector("h1")?.className).toContain("home-enter");
    expect(
      container.querySelector("#launch-promotion")?.parentElement?.className,
    ).toContain("home-card-enter");
    expect(
      container.querySelector('[data-countdown-unit="seconds"]')?.className,
    ).toContain("home-countdown-digit");
    expect(container.querySelector("main .opacity-0")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });
    expect(countdownValue("seconds")).toBe("09");

    // Pre-launch guest auth actions are hidden to match the homepage rules.
    const headerText = container.querySelector("header")?.textContent ?? "";
    expect(headerText).not.toContain("Log in");
    expect(headerText).not.toContain("Get started");
    const footerText = container.querySelector("footer")?.textContent ?? "";
    expect(footerText).not.toContain("Log in");
    expect(footerText).not.toContain("Get started");

    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const openMenu = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open menu"]',
    );
    act(() => {
      openMenu!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    const mobileMenu = container.querySelector("#mobile-menu");
    expect(mobileMenu?.textContent).toContain("How it works");
    expect(mobileMenu?.textContent).toContain("Waitlist");
    expect(mobileMenu?.textContent).not.toContain("Log in");
    expect(mobileMenu?.textContent).not.toContain("Get started");
    rafSpy.mockRestore();
  });

  it("reflects the shared launch clock and restores guest navigation after launch without removing the backend-gated form", async () => {
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS + 60_000);
    await renderWaitlistPage();

    const headerText = container.querySelector("header")?.textContent ?? "";
    expect(headerText).toContain("Log in");
    expect(headerText).toContain("Get started");
    const footerText = container.querySelector("footer")?.textContent ?? "";
    expect(footerText).toContain("Log in");
    expect(footerText).toContain("Get started");

    expect(container.querySelectorAll('[role="timer"]')).toHaveLength(1);
    expect(countdownValue("days")).toBe("0");
    expect(countdownValue("hours")).toBe("00");
    expect(countdownValue("minutes")).toBe("00");
    expect(countdownValue("seconds")).toBe("00");
    // Existing route has no client-side post-launch gate; backend 410 remains authoritative.
    expect(container.querySelector("form")).toBeTruthy();
    expect(container.querySelector('button[type="submit"]')).toBeTruthy();

    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callback(0);
        return 1;
      });
    const openMenu = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open menu"]',
    );
    act(() => {
      openMenu!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    const mobileMenu = container.querySelector("#mobile-menu");
    expect(mobileMenu?.textContent).toContain("Log in");
    expect(mobileMenu?.textContent).toContain("Get started");
    rafSpy.mockRestore();
  });
});
