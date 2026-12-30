import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialDeliveryFormData } from "./types";

const mocks = vi.hoisted(() => ({
  getDelivery: vi.fn(),
  getOrchestration: vi.fn(),
  getBooking: vi.fn(),
  mapDeliveryDetailToFormData: vi.fn(),
  mapOrchestrationToRecommendation: vi.fn(),
  normalizeOrchestrationResult: vi.fn((value: unknown) => value),
}));

vi.mock("@/api/deliveries", () => ({
  getDelivery: mocks.getDelivery,
  getOrchestration: mocks.getOrchestration,
  getBooking: mocks.getBooking,
  mapDeliveryDetailToFormData: mocks.mapDeliveryDetailToFormData,
  mapOrchestrationToRecommendation: mocks.mapOrchestrationToRecommendation,
  normalizeOrchestrationResult: mocks.normalizeOrchestrationResult,
}));

import { restoreCreateDeliverySession } from "./restore-create-delivery-session";

describe("restoreCreateDeliverySession confirmed pricing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getDelivery.mockResolvedValue({
      data: { id: "delivery-1", status: "BOOKED" },
    });
    mocks.mapDeliveryDetailToFormData.mockReturnValue(initialDeliveryFormData);
    mocks.getOrchestration.mockRejectedValue(new Error("orchestration unavailable"));
  });

  it("uses backend pricing fields when restoring a confirmed booking without orchestration", async () => {
    mocks.getBooking.mockResolvedValue({
      data: {
        delivery: { id: "delivery-1", reference: "DOOT-1000", status: "BOOKED" },
        booking: {
          id: "booking-1",
          providerCode: "MOCK",
          serviceCode: "MOCK_BIKE",
          status: "BOOKED",
          providerReference: "PROVIDER-REF-1",
          quote: {
            amount: 185.85,
            currency: "INR",
            providerQuoteAmount: 150,
            platformFeePercent: 5,
            platformFeeAmount: 7.5,
            gstAmount: 28.35,
            customerPayableAmount: 185.85,
          },
          bookedAt: "2026-12-23T06:59:00.000Z",
        },
      },
    });

    const result = await restoreCreateDeliverySession("delivery-1", "confirmed");

    expect(result.kind).toBe("restored");
    if (result.kind !== "restored") return;
    expect(result.recommendation?.thirdPartyCharge).toBe(150);
    expect(result.recommendation?.pricing).toEqual({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      subtotal: 157.5,
      gstPercent: 18,
      gstAmount: 28.35,
      total: 185.85,
    });
  });
});
