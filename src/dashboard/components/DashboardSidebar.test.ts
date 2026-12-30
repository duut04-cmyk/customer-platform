// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return {
    default: function MockLink({
      href,
      children,
      ...rest
    }: {
      href?: string;
      children?: React.ReactNode;
    } & Record<string, unknown>) {
      return createElement("a", { href: href ?? "#", ...rest }, children);
    },
  };
});

import DashboardSidebar from "./DashboardSidebar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

beforeEach(() => {
  document.body.style.overflow = "";
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  document.body.style.overflow = "";
  vi.restoreAllMocks();
});

describe("DashboardSidebar mobile navigation", () => {
  it("scrolls in short viewports, can be closed directly, and locks background scroll", () => {
    const onClose = vi.fn();
    act(() => {
      root!.render(
        createElement(DashboardSidebar, {
          mobileOpen: true,
          onMobileClose: onClose,
        }),
      );
    });

    const drawer = container.querySelector<HTMLElement>('aside[role="dialog"]')!;
    expect(drawer).toBeTruthy();
    expect(drawer.querySelector(".overflow-y-auto.overscroll-contain")).toBeTruthy();
    expect(document.body.style.overflow).toBe("hidden");

    const closeButton = drawer.querySelector<HTMLButtonElement>(
      'button[aria-label="Close navigation menu"]',
    );
    expect(closeButton).toBeTruthy();
    act(() => {
      closeButton!.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(onClose).toHaveBeenCalledTimes(2);

    act(() => {
      root!.unmount();
    });
    root = null;
    expect(document.body.style.overflow).toBe("");
  });
});
