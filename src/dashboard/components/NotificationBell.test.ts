// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

import NotificationBell from "./NotificationBell";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(NotificationBell));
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

describe("NotificationBell responsive dropdown", () => {
  it("clamps the portal dropdown inside a 320px viewport", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", {
      value: 320,
      writable: true,
      configurable: true,
    });

    const triggerWrapper = container!.firstElementChild as HTMLElement;
    vi.spyOn(triggerWrapper, "getBoundingClientRect").mockReturnValue({
      left: 176,
      right: 220,
      top: 8,
      bottom: 48,
      width: 44,
      height: 40,
      x: 176,
      y: 8,
      toJSON: () => ({}),
    } as DOMRect);

    const button = container!.querySelector<HTMLButtonElement>(
      'button[aria-label^="Notifications"]',
    );
    expect(button).toBeTruthy();

    act(() => {
      button!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const portal = [...document.body.children].find(
      (element) => element !== container,
    ) as HTMLElement | undefined;
    expect(portal).toBeTruthy();
    expect(portal!.className).toContain("fixed");
    expect(portal!.className).toContain("z-[100]");
    expect(portal!.className).toContain("w-[min(360px,calc(100vw-2rem))]");
    expect(portal!.style.top).toBe("56px");
    expect(portal!.style.right).toBe("16px");

    act(() => {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect([...document.body.children].includes(portal!)).toBe(false);

    Object.defineProperty(window, "innerWidth", {
      value: originalWidth,
      writable: true,
      configurable: true,
    });
  });
});
