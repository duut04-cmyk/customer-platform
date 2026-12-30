// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PhoneCountrySelect from "./PhoneCountrySelect";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;
let originalInnerWidth = 0;
let originalInnerHeight = 0;

beforeEach(() => {
  originalInnerWidth = window.innerWidth;
  originalInnerHeight = window.innerHeight;
  Object.defineProperty(window, "innerWidth", {
    value: 320,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", {
    value: 700,
    writable: true,
    configurable: true,
  });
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
  document.body.innerHTML = "";
  Object.defineProperty(window, "innerWidth", {
    value: originalInnerWidth,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(window, "innerHeight", {
    value: originalInnerHeight,
    writable: true,
    configurable: true,
  });
  vi.restoreAllMocks();
});

function renderSelect(onChange: (value?: string) => void) {
  act(() => {
    root!.render(
      createElement(PhoneCountrySelect, {
        value: "IN",
        onChange,
        options: [
          { value: "IN", label: "India" },
          { value: "US", label: "United States" },
        ],
        iconComponent: () => createElement("span"),
        "aria-label": "Phone number country",
      }),
    );
  });
  const trigger = container!.firstElementChild as HTMLElement;
  vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
    left: 35,
    right: 108,
    top: 509,
    bottom: 547,
    width: 73,
    height: 38,
    x: 35,
    y: 509,
    toJSON: () => ({}),
  } as DOMRect);
}

describe("PhoneCountrySelect portal dropdown", () => {
  it("renders the country list in a viewport-clamped portal and selects an option", () => {
    const onChange = vi.fn();
    renderSelect(onChange);

    const trigger = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Phone number country"]',
    );
    expect(trigger).toBeTruthy();
    act(() => {
      trigger!.click();
    });

    const dropdown = [...document.body.children].find(
      (element) => element !== container,
    ) as HTMLElement | undefined;
    expect(dropdown).toBeTruthy();
    expect(dropdown!.className).toContain("fixed");
    expect(dropdown!.className).toContain("z-[100]");
    expect(dropdown!.style.left).toBe("16px");
    expect(dropdown!.style.width).toBe("288px");
    expect(dropdown!.style.maxHeight).toBe("280px");
    expect(dropdown!.querySelector('[role="listbox"]')).toBeTruthy();

    const usButton = [...dropdown!.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("United States"),
    );
    expect(usButton).toBeTruthy();
    act(() => {
      usButton!.click();
    });
    expect(onChange).toHaveBeenCalledWith("US");
    expect(document.body.querySelector('[role="listbox"]')).toBeNull();
  });

  it("closes the portal on Escape without reaching parent bubble listeners", () => {
    renderSelect(vi.fn());
    const parentEscape = vi.fn();
    document.addEventListener("keydown", parentEscape);
    try {
      const trigger = container!.querySelector<HTMLButtonElement>(
        'button[aria-label="Phone number country"]',
      );
      act(() => {
        trigger!.click();
      });
      expect(document.body.querySelector('[role="listbox"]')).toBeTruthy();

      act(() => {
        document.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
      });
      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
      expect(parentEscape).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", parentEscape);
    }
  });
});
