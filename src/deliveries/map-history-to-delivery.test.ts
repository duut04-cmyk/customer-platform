import { describe, expect, it } from "vitest";
import type {
  DeliveryHistoryDetail,
  DeliveryHistoryPricingBreakdown,
} from "@/api/deliveries/delivery.types";
import { mapHistoryToDelivery } from "./map-history-to-delivery";

const CREATED_AT = "2026-12-23T06:59:00.000Z";

function historyFixture(
  bookingQuote: NonNullable<DeliveryHistoryDetail["booking"]>["quote"] | undefined,
  paymentBreakdown?: DeliveryHistoryPricingBreakdown,
  orchestrationQuote?: NonNullable<
    NonNullable<DeliveryHistoryDetail["orchestration"]>["selectedOption"]
  >["quote"],
): DeliveryHistoryDetail {
  return {
    delivery: {
      id: "de4f71dd-116c-41c4-ab9a-6af19ad9c7ac",
      reference: "DOOT-1000",
      status: "BOOKED",
      specialInstructions: null,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
    pickup: {
      addressText: "Synthetic Pickup, Chandigarh, India",
      contactName: "Pickup Contact",
      contactPhone: {
        countryCode: "+91",
        number: "9000000001",
        e164: "+919000000001",
      },
      instructions: null,
      latitude: null,
      longitude: null,
    },
    drop: {
      addressText: "Synthetic Drop, Chandigarh, India",
      contactName: "Drop Contact",
      contactPhone: {
        countryCode: "+91",
        number: "9000000002",
        e164: "+919000000002",
      },
      instructions: null,
      latitude: null,
      longitude: null,
    },
    package: {
      packageType: "DOCUMENT",
      sizeTier: "SMALL",
      description: "Synthetic pricing fixture",
      weightKg: 0.5,
      lengthCm: null,
      widthCm: null,
      heightCm: null,
      quantity: 1,
      requirements: [],
      photos: [],
    },
    schedule: {
      mode: "ASAP",
      timezone: "Asia/Kolkata",
      scheduledAt: null,
      windowStart: null,
      windowEnd: null,
    },
    timeline: [],
    orchestration: orchestrationQuote
      ? {
          id: "orchestration-1",
          attemptNumber: 1,
          completedAt: CREATED_AT,
          selectedOption: {
            providerCode: "MOCK",
            serviceCode: "MOCK_BIKE",
            quote: orchestrationQuote,
            selectionReason: "Synthetic selection",
          },
        }
      : null,
    booking: bookingQuote
      ? {
          id: "booking-1",
          providerCode: "MOCK",
          serviceCode: "MOCK_BIKE",
          status: "BOOKED",
          providerReference: "PROVIDER-REF-1",
          providerOrderId: null,
          quote: bookingQuote,
          bookedAt: CREATED_AT,
        }
      : null,
    driver: {},
    tracking: { latest: null, history: [] },
    otp: { pickup: null, delivery: null },
    rating: null,
    feedback: null,
    cancellation: null,
    payment: paymentBreakdown
      ? {
          id: "payment-1",
          status: "PAID",
          amount: paymentBreakdown.customerPayableAmount,
          currency: paymentBreakdown.currency,
          pricingBreakdown: paymentBreakdown,
        }
      : null,
  } as unknown as DeliveryHistoryDetail;
}

const pricing5Percent = {
  providerQuoteAmount: 150,
  platformFeePercent: 5,
  platformFeeAmount: 7.5,
  subtotal: 157.5,
  gstPercent: 18,
  gstAmount: 28.35,
  customerPayableAmount: 185.85,
  currency: "INR",
};

const bookingQuote5Percent = {
  amount: 185.85,
  providerQuoteAmount: 150,
  platformFeePercent: 5,
  platformFeeAmount: 7.5,
  gstAmount: 28.35,
  customerPayableAmount: 185.85,
  currency: "INR",
};

describe("mapHistoryToDelivery pricing", () => {
  it("uses the frozen backend payment pricing breakdown for detail views", () => {
    const delivery = mapHistoryToDelivery(
      historyFixture(bookingQuote5Percent, pricing5Percent),
    );
    expect(delivery.thirdPartyCharge).toBe(150);
    expect(delivery.pricing).toEqual({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      subtotal: 157.5,
      gstPercent: 18,
      gstAmount: 28.35,
      total: 185.85,
    });
  });

  it("uses server-priced booking quote fields when payment history is absent", () => {
    const delivery = mapHistoryToDelivery(historyFixture(bookingQuote5Percent));
    expect(delivery.pricing).toMatchObject({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      gstAmount: 28.35,
      total: 185.85,
    });
  });

  it("uses server-priced orchestration quote fields before payment exists", () => {
    const delivery = mapHistoryToDelivery(
      historyFixture(undefined, undefined, {
        amount: 150,
        currency: "INR",
        customerPayableAmount: 185.85,
        platformFeePercent: 5,
        platformFeeAmount: 7.5,
        gstAmount: 28.35,
      }),
    );
    expect(delivery.pricing).toMatchObject({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      total: 185.85,
    });
  });

  it("preserves the legacy 10% fallback for quote snapshots without server pricing", () => {
    const delivery = mapHistoryToDelivery(
      historyFixture({ amount: 150, currency: "INR" }),
    );
    expect(delivery.pricing).toMatchObject({
      thirdPartyCharge: 150,
      platformFeePercent: 10,
      platformFeeAmount: 15,
      gstAmount: 29.7,
      total: 194.7,
    });
  });
});
