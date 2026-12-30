// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return {
    default: function MockLink({
      href,
      children,
      ...rest
    }: {
      href?: string;
      children?: React.ReactNode;
    } & Record<string, unknown>) {
      return h("a", { href: href ?? "#", ...rest }, children);
    },
  };
});

import type { Delivery } from "../../types";
import DeliverySummaryHeroCard from "./DeliverySummaryHeroCard";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const delivery = {
  id: "de4f71dd-116c-41c4-ab9a-6af19ad9c7ac",
  reference: "DOOT-1000",
  status: "in_transit",
  statusLabel: "In transit",
  pickup: {
    address: "Phase 4E Test Pickup, Sector 17, Chandigarh, India",
    city: "Chandigarh",
    latitude: null,
    longitude: null,
  },
  dropoff: {
    address: "Phase 4E Test Drop, Sector 22, Chandigarh, India",
    city: "Chandigarh",
    latitude: null,
    longitude: null,
  },
  selectedService: "Standard delivery",
  serviceType: "Standard delivery",
  serviceTagline:
    "Selected Because It Provided The Strongest Overall Combination Of Price, ETA, Provider Priority, Service Availability.",
  dateLabel: "Today 12:29 pm",
  bookedAtLabel: "Today 12:29 pm",
  estimatedArrival: "Pending update",
  pickupWindowLabel: "Today",
  pricing: {
    total: 194.7,
  },
} as unknown as Delivery;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

beforeEach(() => {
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
  vi.restoreAllMocks();
});

describe("DeliverySummaryHeroCard responsive layout", () => {
  it("stacks the service summary below the delivery reference until lg and prevents reference splitting", () => {
    act(() => {
      root!.render(createElement(DeliverySummaryHeroCard, { delivery }));
    });

    const reference = [...container!.querySelectorAll("h2")].find(
      (element) => element.textContent === "DOOT-1000",
    );
    expect(reference).toBeTruthy();
    expect(reference!.classList.contains("whitespace-nowrap")).toBe(true);

    const topRow = reference!.closest("section > div > div");
    expect(topRow).toBeTruthy();
    expect(topRow!.classList.contains("flex-col")).toBe(true);
    expect(topRow!.classList.contains("lg:flex-row")).toBe(true);
    expect(topRow!.classList.contains("sm:flex-row")).toBe(false);

    const serviceColumn = topRow!.lastElementChild as HTMLElement;
    expect(serviceColumn.className).toContain("w-full");
    expect(serviceColumn.className).toContain("min-w-0");
    expect(serviceColumn.className).toContain("lg:w-[42%]");
    expect(serviceColumn.className).toContain("lg:max-w-[700px]");
    expect(serviceColumn.className).toContain("lg:shrink-0");
    expect(serviceColumn.className).toContain("xl:w-[44%]");
    expect(serviceColumn.className).toContain("2xl:w-[45%]");

    const serviceCard = serviceColumn.firstElementChild as HTMLElement;
    expect(serviceCard.className).toContain("min-w-0");
  });
});
