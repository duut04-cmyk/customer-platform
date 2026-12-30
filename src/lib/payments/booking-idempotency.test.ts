import { describe, expect, it } from "vitest";
import {
  bookingConfirmIdempotencyKey,
  bookingOperationIdempotencyKeys,
  bookingPaymentIdempotencyKey,
} from "./booking-idempotency";

const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

describe("booking idempotency keys", () => {
  it("derives stable keys from the delivery id for retries and reloads", () => {
    const deliveryId = "6f1c1fbe-5c6c-4e6e-9f3d-2b1a9d8c7e6f";

    const first = bookingOperationIdempotencyKeys(deliveryId);
    const afterReload = bookingOperationIdempotencyKeys(deliveryId);

    expect(afterReload).toEqual(first);
    expect(first.paymentIdempotencyKey).toBe(bookingPaymentIdempotencyKey(deliveryId));
    expect(first.confirmIdempotencyKey).toBe(bookingConfirmIdempotencyKey(deliveryId));
    expect(first.paymentIdempotencyKey).not.toBe(first.confirmIdempotencyKey);
  });

  it("uses different keys for different deliveries", () => {
    const a = bookingOperationIdempotencyKeys("delivery-a");
    const b = bookingOperationIdempotencyKeys("delivery-b");

    expect(a.paymentIdempotencyKey).not.toBe(b.paymentIdempotencyKey);
    expect(a.confirmIdempotencyKey).not.toBe(b.confirmIdempotencyKey);
  });

  it("produces keys within the backend maximum length", () => {
    const keys = bookingOperationIdempotencyKeys(
      "12345678-1234-1234-1234-123456789012",
    );

    expect(keys.paymentIdempotencyKey.length).toBeLessThanOrEqual(
      MAX_IDEMPOTENCY_KEY_LENGTH,
    );
    expect(keys.confirmIdempotencyKey.length).toBeLessThanOrEqual(
      MAX_IDEMPOTENCY_KEY_LENGTH,
    );
  });

  it("trims the delivery id and rejects empty ids", () => {
    expect(bookingConfirmIdempotencyKey(" delivery-1 ")).toBe(
      bookingConfirmIdempotencyKey("delivery-1"),
    );
    expect(() => bookingPaymentIdempotencyKey("   ")).toThrow(/deliveryId/);
  });
});
