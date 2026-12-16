import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createPaymentForDelivery: vi.fn(),
  confirmDelivery: vi.fn(),
  requiresCashfreeCheckout: vi.fn(),
  rememberCheckoutDeliveryId: vi.fn(),
  openCashfreeCheckout: vi.fn(),
  waitForPaymentPaid: vi.fn(),
  isCashfreeCheckoutEnabled: vi.fn(),
}));

vi.mock("@/api/payments", () => ({
  createPaymentForDelivery: mocks.createPaymentForDelivery,
}));
vi.mock("@/api/deliveries", () => ({
  confirmDelivery: mocks.confirmDelivery,
}));
vi.mock("@/config/payment-env", () => ({
  isCashfreeCheckoutEnabled: mocks.isCashfreeCheckoutEnabled,
}));
vi.mock("./payment-checkout", () => ({
  requiresCashfreeCheckout: mocks.requiresCashfreeCheckout,
}));
vi.mock("./checkout-delivery-id", () => ({
  rememberCheckoutDeliveryId: mocks.rememberCheckoutDeliveryId,
}));
vi.mock("./open-cashfree-checkout", () => ({
  openCashfreeCheckout: mocks.openCashfreeCheckout,
}));
vi.mock("./wait-for-paid", () => ({
  waitForPaymentPaid: mocks.waitForPaymentPaid,
}));

import {
  bookingConfirmIdempotencyKey,
  bookingPaymentIdempotencyKey,
} from "./booking-idempotency";
import { completeBookingWithPayment } from "./complete-booking-with-payment";

const DELIVERY_ID = "6f1c1fbe-5c6c-4e6e-9f3d-2b1a9d8c7e6f";

function payment(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      payment: {
        id: "pay-1",
        deliveryId: DELIVERY_ID,
        amount: 100,
        currency: "INR",
        status: "PAID",
        gateway: "STUB",
        gatewayOrderId: "order-1",
        paymentSessionId: null,
        paidAt: new Date().toISOString(),
        refundedAmount: 0,
        latestAttempt: null,
        ...overrides,
      },
    },
  };
}

function confirmed() {
  return {
    data: {
      delivery: { reference: "DOOT-1", status: "BOOKED" },
      booking: {
        confirmationState: "CONFIRMED",
        customerMessage: null,
        assignedCourierName: null,
        awbCode: null,
        status: "BOOKED",
      },
    },
  };
}

describe("completeBookingWithPayment idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createPaymentForDelivery.mockResolvedValue(payment());
    mocks.confirmDelivery.mockResolvedValue(confirmed());
    mocks.requiresCashfreeCheckout.mockReturnValue(false);
    mocks.isCashfreeCheckoutEnabled.mockReturnValue(false);
  });

  it("reuses stable per-delivery keys across retries", async () => {
    mocks.confirmDelivery
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce(confirmed());

    await expect(
      completeBookingWithPayment({ deliveryId: DELIVERY_ID }),
    ).rejects.toThrow("network error");

    await completeBookingWithPayment({ deliveryId: DELIVERY_ID });

    expect(mocks.createPaymentForDelivery).toHaveBeenCalledTimes(2);
    expect(mocks.createPaymentForDelivery.mock.calls[0]?.[1]).toBe(
      bookingPaymentIdempotencyKey(DELIVERY_ID),
    );
    expect(mocks.createPaymentForDelivery.mock.calls[1]?.[1]).toBe(
      mocks.createPaymentForDelivery.mock.calls[0]?.[1],
    );

    expect(mocks.confirmDelivery).toHaveBeenCalledTimes(2);
    expect(mocks.confirmDelivery.mock.calls[0]?.[1]).toBe(
      bookingConfirmIdempotencyKey(DELIVERY_ID),
    );
    expect(mocks.confirmDelivery.mock.calls[1]?.[1]).toBe(
      mocks.confirmDelivery.mock.calls[0]?.[1],
    );
  });

  it("reuses the same keys after a page reload (fresh call, no in-memory state)", async () => {
    await completeBookingWithPayment({ deliveryId: DELIVERY_ID });
    const firstPaymentKey = mocks.createPaymentForDelivery.mock.calls[0]?.[1];
    const firstConfirmKey = mocks.confirmDelivery.mock.calls[0]?.[1];

    await completeBookingWithPayment({ deliveryId: DELIVERY_ID });

    expect(mocks.createPaymentForDelivery.mock.calls[1]?.[1]).toBe(firstPaymentKey);
    expect(mocks.confirmDelivery.mock.calls[1]?.[1]).toBe(firstConfirmKey);
  });

  it("skips checkout and confirm replay when the refreshed payment is already PAID", async () => {
    const result = await completeBookingWithPayment({ deliveryId: DELIVERY_ID });

    expect(mocks.openCashfreeCheckout).not.toHaveBeenCalled();
    expect(mocks.waitForPaymentPaid).not.toHaveBeenCalled();
    expect(mocks.confirmDelivery).toHaveBeenCalledWith(
      DELIVERY_ID,
      bookingConfirmIdempotencyKey(DELIVERY_ID),
    );
    expect(result.confirmationState).toBe("CONFIRMED");
  });

  it("honors explicit idempotency keys", async () => {
    await completeBookingWithPayment({
      deliveryId: DELIVERY_ID,
      paymentIdempotencyKey: "custom-pay",
      confirmIdempotencyKey: "custom-confirm",
    });

    expect(mocks.createPaymentForDelivery).toHaveBeenCalledWith(
      DELIVERY_ID,
      "custom-pay",
    );
    expect(mocks.confirmDelivery).toHaveBeenCalledWith(
      DELIVERY_ID,
      "custom-confirm",
    );
  });
});
