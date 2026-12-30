import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/errors";
import type { Delivery } from "../types";

const mocks = vi.hoisted(() => ({
  getDelivery: vi.fn(),
  getTracking: vi.fn(),
  getDriver: vi.fn(),
  getDeliveryHistory: vi.fn(),
  patchDeliveryFromLivePoll: vi.fn(),
  mapHistoryToDelivery: vi.fn(),
}));

vi.mock("@/api/deliveries/delivery.api", () => ({
  getDelivery: mocks.getDelivery,
  getTracking: mocks.getTracking,
  getDriver: mocks.getDriver,
  getDeliveryHistory: mocks.getDeliveryHistory,
}));
vi.mock("../map-history-to-delivery", () => ({
  patchDeliveryFromLivePoll: mocks.patchDeliveryFromLivePoll,
  mapHistoryToDelivery: mocks.mapHistoryToDelivery,
}));

import { fetchDeliveryLiveSnapshot } from "./fetch-delivery-live-snapshot";

const current = { id: "d1", status: "in_transit" } as Delivery;
const next = { id: "d1", status: "in_transit", refreshed: true } as Delivery;

describe("fetchDeliveryLiveSnapshot abort lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getDelivery.mockResolvedValue({ data: { status: "in_transit" } });
    mocks.getTracking.mockResolvedValue({ data: { tracking: null } });
    mocks.getDriver.mockResolvedValue({ data: { driver: null } });
    mocks.patchDeliveryFromLivePoll.mockReturnValue({
      next,
      statusChanged: false,
    });
    mocks.getDeliveryHistory.mockResolvedValue({ data: { history: true } });
    mocks.mapHistoryToDelivery.mockReturnValue({
      id: "d1",
      status: "delivered",
    });
  });

  it("passes the abort signal to every request and returns the merged snapshot", async () => {
    const controller = new AbortController();
    const result = await fetchDeliveryLiveSnapshot(
      "d1",
      current,
      controller.signal,
    );

    expect(result).toBe(next);
    expect(mocks.getDelivery).toHaveBeenCalledWith("d1", {
      signal: controller.signal,
    });
    expect(mocks.getTracking).toHaveBeenCalledWith("d1", {
      signal: controller.signal,
    });
    expect(mocks.getDriver).toHaveBeenCalledWith("d1", {
      signal: controller.signal,
    });
    expect(mocks.getDeliveryHistory).not.toHaveBeenCalled();
  });

  it("does not issue a fallback history request after an abort", async () => {
    const controller = new AbortController();
    controller.abort();
    mocks.getDelivery.mockRejectedValue(
      new ApiError({
        status: 0,
        message: "Request was cancelled.",
        code: "REQUEST_ABORTED",
      }),
    );

    await expect(
      fetchDeliveryLiveSnapshot("d1", current, controller.signal),
    ).rejects.toMatchObject({ code: "REQUEST_ABORTED" });
    expect(mocks.getDeliveryHistory).not.toHaveBeenCalled();
  });

  it("falls back to full history on non-abort request failures", async () => {
    mocks.getDelivery.mockRejectedValue(new Error("upstream failure"));

    const result = await fetchDeliveryLiveSnapshot("d1", current);

    expect(mocks.getDeliveryHistory).toHaveBeenCalledWith("d1", undefined);
    expect(result).toEqual({ id: "d1", status: "delivered" });
  });
});
