// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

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

import type { Delivery } from "@/deliveries/types";
import DeliveryCard from "./DeliveryCard";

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

const delivery: Delivery = {
  id: "delivery-1",
  reference: "D1",
  status: "delivered",
  statusLabel: "Delivered",
  pickup: { city: "Chandigarh", address: "Sector 17, Chandigarh" },
  dropoff: { city: "Mohali", address: "Sector 22, Mohali" },
  packageType: "DOCUMENT",
  weight: "0.5 kg",
  dimensions: "",
  requirements: [],
  dateLabel: "Today",
  listTimeLabel: "Today 12:03 PM",
  estimatedArrival: "12:30 PM",
  driverInitials: "D",
  timeline: [],
  selectedService: "Standard delivery",
};

describe("DeliveryCard responsive row layout", () => {
  it("keeps the compact mobile grid and expands to five columns at sm+", () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root!.render(createElement(DeliveryCard, { delivery, variant: "row" }));
    });

    const link = container.querySelector("a")!;
    expect(link.classList.contains("grid")).toBe(true);
    expect(link.className).toContain("grid-cols-[auto_minmax(0,1fr)_auto]");
    expect(link.className).toContain(
      "sm:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto]",
    );

    const directChildren = [...link.children] as HTMLElement[];
    const mobileStatus = directChildren.find((child) =>
      child.className.includes("sm:hidden"),
    );
    expect(mobileStatus).toBeTruthy();
    expect(mobileStatus!.textContent).toContain("Delivered");
    const desktopStatus = directChildren.find(
      (child) =>
        child.className.includes("sm:flex") && child.textContent?.includes("Delivered"),
    );
    expect(desktopStatus).toBeTruthy();
  });
});
