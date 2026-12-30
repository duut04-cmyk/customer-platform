// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DeliveryPricing } from "@/deliveries/pricing";
import PricingBreakdown from "./PricingBreakdown";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pricing5Percent: DeliveryPricing = {
  thirdPartyCharge: 150,
  platformFeePercent: 5,
  platformFeeAmount: 7.5,
  subtotal: 157.5,
  gstPercent: 18,
  gstAmount: 28.35,
  total: 185.85,
};

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function render(props: Parameters<typeof PricingBreakdown>[0]) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(PricingBreakdown, props));
  });
  return container;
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
});

describe("PricingBreakdown backend fee display", () => {
  it("labels the persisted 5% promotional platform fee instead of the 10% default", () => {
    const rendered = render({
      pricing: pricing5Percent,
      showNote: true,
    });
    const text = (rendered.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("₹150.00");
    expect(text).toContain("₹7.50");
    expect(text).toContain("₹28.35");
    expect(text).toContain("₹185.85");
    expect(text).toContain("5% platform fee");
    expect(text).toContain("Doot adds a 5% platform fee. GST is calculated at 18%.");
    expect(text).not.toContain("10% platform fee");
  });

  it("uses the pricing fee percent for order-summary labels and totals", () => {
    const rendered = render({
      pricing: pricing5Percent,
      variant: "order-summary",
    });
    const text = (rendered.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Platform fee (5%)");
    expect(text).toContain("₹185.85");
    expect(text).not.toContain("Platform fee (10%)");
  });
});
