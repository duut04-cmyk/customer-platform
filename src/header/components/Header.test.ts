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

vi.mock("react-icons/vsc", async () => {
  const { createElement } = await import("react");
  return {
    VscThreeBars: () => createElement("svg", { "aria-hidden": "true" }),
  };
});

import { useAuthStore } from "@/stores/auth.store";
import Header from "./Header";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderHeader(props: {
  onLogin?: () => void;
  onGetStarted?: () => void;
  showGuestActions?: boolean;
}) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(Header, props));
  });
}

function openMobileMenu() {
  const menuButton = container!.querySelector<HTMLButtonElement>(
    'button[aria-label="Open menu"]',
  );
  expect(menuButton).toBeTruthy();
  act(() => {
    menuButton!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  expect(container!.querySelector("#mobile-menu")).toBeTruthy();
}

beforeEach(() => {
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    callback(0);
    return 1;
  });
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
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Header launch-state navigation", () => {
  it("hides Login and Get started across desktop and mobile navigation before launch", () => {
    renderHeader({
      onLogin: vi.fn(),
      onGetStarted: vi.fn(),
      showGuestActions: false,
    });

    const headerText = container!.textContent ?? "";
    expect(headerText).not.toContain("Log in");
    expect(headerText).not.toContain("Get started");
    expect(container!.querySelector('a[href="/"]')).toBeTruthy();

    const desktopNav = container!.querySelector('nav[aria-label="Main navigation"]');
    expect(desktopNav?.textContent).toContain("How it works");
    expect(desktopNav?.textContent).toContain("Waitlist");
    expect(desktopNav?.textContent).toContain("For individuals");
    expect(desktopNav?.textContent).toContain("For businesses");

    openMobileMenu();
    const mobileMenu = container!.querySelector("#mobile-menu");
    expect(mobileMenu?.textContent).toContain("How it works");
    expect(mobileMenu?.textContent).toContain("Waitlist");
    expect(mobileMenu?.textContent).toContain("For individuals");
    expect(mobileMenu?.textContent).toContain("For businesses");
    expect(mobileMenu?.textContent).not.toContain("Log in");
    expect(mobileMenu?.textContent).not.toContain("Get started");
  });

  it("shows Login and Get started in desktop and mobile navigation at/after launch", () => {
    renderHeader({});

    expect(container!.textContent).toContain("Log in");
    expect(container!.textContent).toContain("Get started");

    openMobileMenu();
    const mobileMenu = container!.querySelector("#mobile-menu");
    expect(mobileMenu?.textContent).toContain("Log in");
    expect(mobileMenu?.textContent).toContain("Get started");
    expect(
      mobileMenu?.querySelector(".overflow-y-auto.overscroll-contain"),
    ).toBeTruthy();
  });

  it("keeps body scroll locked when the mobile menu hands off to an auth modal", () => {
    vi.useFakeTimers();
    renderHeader({ onGetStarted: vi.fn() });
    openMobileMenu();
    expect(document.body.style.overflow).toBe("hidden");

    const authModal = document.createElement("div");
    authModal.setAttribute("role", "dialog");
    authModal.setAttribute("aria-modal", "true");
    document.body.appendChild(authModal);

    const closeButton = container!.querySelector<HTMLButtonElement>(
      '#mobile-menu button[aria-label="Close menu"]',
    );
    expect(closeButton).toBeTruthy();
    act(() => {
      closeButton!.click();
      vi.advanceTimersByTime(300);
    });

    expect(container!.querySelector("#mobile-menu")).toBeNull();
    expect(document.body.style.overflow).toBe("hidden");

    authModal.remove();
    document.body.style.overflow = "";
    vi.useRealTimers();
  });
});
