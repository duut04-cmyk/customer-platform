// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigationMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: navigationMocks.replace,
    push: navigationMocks.push,
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(navigationMocks.search),
  usePathname: () => "/",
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

vi.mock("react-icons/vsc", async () => {
  const { createElement } = await import("react");
  return {
    VscThreeBars: () => createElement("svg", { "aria-hidden": "true" }),
  };
});

vi.mock("@/auth", async () => {
  const { createElement } = await import("react");
  return {
    AuthModal: ({
      mode,
      onSwitchMode,
    }: {
      mode: string | null;
      onSwitchMode: (mode: "login" | "signup") => void;
    }) =>
      mode
        ? createElement(
            "div",
            { "data-auth-modal": mode },
            createElement(
              "button",
              {
                type: "button",
                "data-switch-login": true,
                onClick: () => onSwitchMode("login"),
              },
              "Switch to login",
            ),
          )
        : null,
  };
});

import { useAuthStore } from "@/stores/auth.store";
import { HOMEPAGE_LAUNCH_AT_MS } from "../launchState";
import HomePage from "./Home";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

async function renderHome() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(HomePage));
  });
}

function countdownValue(unit: string): string | null {
  return (
    container!.querySelector(`[data-countdown-unit="${unit}"]`)?.textContent ?? null
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  navigationMocks.replace.mockReset();
  navigationMocks.push.mockReset();
  navigationMocks.search = "";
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

describe("Customer Platform homepage launch states", () => {
  it("renders the pre-launch centered homepage with waitlist actions, announcement, and live countdown", async () => {
    const preLaunchNow = Date.parse("2027-01-12T18:29:50.000Z");
    vi.setSystemTime(preLaunchNow);
    await renderHome();

    const text = container!.textContent ?? "";
    expect(text).toContain("DOOT — WAITLIST LAUNCH 2027");
    expect(text).toContain("We're launching January 13, 2027");
    expect(text).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(text).toContain(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(text).not.toContain("5% OFF platform fees");
    expect(text).not.toContain("5% discount on the platform fees");
    expect(text).not.toContain("not a discount on the entire booking amount");
    expect(text).toContain("January 13, 2027 through April 12, 2027 inclusive IST");
    expect(text).toContain("January 12, 2027");
    expect(text).toContain(
      "Joining the waitlist does not guarantee promotional eligibility.",
    );
    expect(text).toContain("Doot's backend determines eligibility");
    expect(text).not.toContain("January 13, 2027, 00:00:00.000 IST");
    expect(text).not.toContain("00:00:00");
    expect(text).not.toContain("23:59:59");
    expect(text).not.toContain("Log in");
    expect(text).not.toContain("Get started");

    const hero = container!.querySelector("#home");
    expect(hero?.querySelector('a[href="/waitlist"]')?.textContent).toContain(
      "Join the Waitlist",
    );
    expect(hero?.querySelector("button")).toBeNull();

    const announcement = container!.querySelector("#waitlist-launch");
    expect(announcement).toBeTruthy();
    expect(announcement?.querySelector('a[href="/waitlist"]')?.textContent).toContain(
      "Join the Waitlist",
    );
    expect(
      container!.querySelector("#for-individuals a[href='/waitlist']"),
    ).toBeTruthy();
    expect(
      container!.querySelector("#for-businesses a[href='/waitlist']"),
    ).toBeTruthy();
    expect(container!.querySelector("#get-started a[href='/waitlist']")).toBeTruthy();

    expect(container!.querySelector('[role="timer"]')).toBeTruthy();
    expect(countdownValue("days")).toBe("0");
    expect(countdownValue("hours")).toBe("00");
    expect(countdownValue("minutes")).toBe("00");
    expect(countdownValue("seconds")).toBe("10");

    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });
    expect(countdownValue("seconds")).toBe("09");
    expect(navigationMocks.replace).not.toHaveBeenCalled();
  });

  it("transitions automatically from pre-launch to post-launch exactly at the launch instant", async () => {
    const justBeforeLaunch = HOMEPAGE_LAUNCH_AT_MS - 1;
    vi.setSystemTime(justBeforeLaunch);
    await renderHome();

    expect(container!.querySelector("#waitlist-launch")).toBeTruthy();
    expect(container!.textContent).not.toContain("Log in");
    expect(container!.textContent).not.toContain("Get started");
    expect(container!.querySelector("#home button")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(container!.querySelector("#waitlist-launch")).toBeNull();
    expect(container!.querySelector('[role="timer"]')).toBeNull();
    const text = container!.textContent ?? "";
    expect(text).not.toContain("DOOT — WAITLIST LAUNCH 2027");
    expect(text).not.toContain("We're launching January 13, 2027");
    expect(text).toContain("Log in");
    expect(text).toContain("Get started");

    const header = container!.querySelector("header");
    expect(header?.textContent).toContain("Log in");
    expect(header?.textContent).toContain("Get started");

    const footer = container!.querySelector("footer");
    expect(footer?.textContent).toContain("Log in");
    expect(footer?.textContent).toContain("Get started");

    const hero = container!.querySelector("#home");
    expect(hero?.textContent).toContain("Get started");
    expect(hero?.querySelector('a[href="/waitlist"]')).toBeNull();
    expect(container!.querySelector("#for-individuals button")?.textContent).toContain(
      "Get started",
    );
    expect(container!.querySelector("#get-started button")?.textContent).toContain(
      "Get started",
    );
    expect(navigationMocks.replace).not.toHaveBeenCalled();
  });

  it("renders post-launch homepage controls immediately for an already-launched session", async () => {
    const postLaunchNow = HOMEPAGE_LAUNCH_AT_MS + 60_000;
    vi.setSystemTime(postLaunchNow);
    await renderHome();

    expect(container!.querySelector("#waitlist-launch")).toBeNull();
    expect(container!.querySelector('[role="timer"]')).toBeNull();
    const header = container!.querySelector("header");
    expect(header?.textContent).toContain("Log in");
    expect(header?.textContent).toContain("Get started");
    const hero = container!.querySelector("#home");
    expect(hero?.textContent).toContain("Get started");
    expect(hero?.querySelector('a[href="/waitlist"]')).toBeNull();
    expect(container!.querySelector("footer")?.textContent).toContain("Log in");
  });

  it("does not open an auth modal from URL auth params before launch, but opens it after launch", async () => {
    navigationMocks.search = "auth=signup&next=%2Fdashboard";
    vi.setSystemTime(HOMEPAGE_LAUNCH_AT_MS - 1);
    await renderHome();

    expect(container!.querySelector("[data-auth-modal]")).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(container!.querySelector('[data-auth-modal="signup"]')).toBeTruthy();
    expect(navigationMocks.replace).not.toHaveBeenCalled();

    act(() => {
      container!.querySelector<HTMLButtonElement>("[data-switch-login]")!.click();
    });
    expect(container!.querySelector('[data-auth-modal="login"]')).toBeTruthy();
    expect(container!.querySelector('[data-auth-modal="signup"]')).toBeNull();
  });

  it("places the launch announcement, countdown, and waitlist CTA inside the hero before supporting sections", async () => {
    vi.setSystemTime(Date.parse("2027-01-12T18:29:50.000Z"));
    await renderHome();

    const hero = container!.querySelector("#home");
    const announcement = container!.querySelector("#waitlist-launch");
    expect(hero).toBeTruthy();
    expect(announcement).toBeTruthy();
    expect(hero!.contains(announcement)).toBe(true);
    expect(hero!.querySelector('[role="timer"]')).toBeTruthy();
    expect(
      hero!.querySelector('#waitlist-launch a[href="/waitlist"]')?.textContent,
    ).toContain("Join the Waitlist");
    expect(container!.querySelectorAll('[role="timer"]')).toHaveLength(1);

    const howItWorks = container!.querySelector("#how-it-works");
    expect(howItWorks).toBeTruthy();
    expect(
      announcement!.compareDocumentPosition(howItWorks!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(container!.querySelector("#home h1")?.className).toContain("home-enter");
    expect(
      container!.querySelector("#waitlist-launch")?.parentElement?.className,
    ).toContain("home-card-enter");
    expect(
      container!.querySelector('#waitlist-launch a[href="/waitlist"]')?.className,
    ).toContain("home-cta");
    expect(container!.querySelector("#home .opacity-0")).toBeNull();
    expect(container!.querySelector("#home .invisible")).toBeNull();
  });
});
