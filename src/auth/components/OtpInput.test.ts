// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OTP_LENGTH } from "../auth.constants";
import OtpInput from "./OtpInput";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  vi.restoreAllMocks();
});

describe("OtpInput responsive sizing", () => {
  it("lets OTP boxes shrink to fit narrow auth modals", () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root!.render(createElement(OtpInput, { value: "", onChange: vi.fn() }));
    });

    const group = container.firstElementChild as HTMLElement;
    expect(group.className).toContain("w-full");
    expect(group.className).toContain("min-w-0");
    const inputs = [...container.querySelectorAll("input")];
    expect(inputs).toHaveLength(OTP_LENGTH);
    for (const input of inputs) {
      expect(input.className).toContain("min-w-0");
      expect(input.className).toContain("flex-1");
      expect(input.className).toContain("max-w-11");
    }
  });
});
