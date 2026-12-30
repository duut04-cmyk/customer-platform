/**
 * Stable idempotency keys for the payment + confirmation steps of one delivery.
 *
 * The keys are derived from the delivery id (which survives reloads and is
 * restored from the URL) instead of being regenerated per HTTP attempt, so a
 * retry, double click, or page reload replays the same logical operation.
 */
const PAYMENT_CREATE_KEY_PREFIX = "delivery-payment-create:";
const CONFIRM_BOOKING_KEY_PREFIX = "delivery-confirm:";

function requireDeliveryId(deliveryId: string): string {
  const trimmed = deliveryId.trim();
  if (!trimmed) {
    throw new Error("deliveryId is required to derive booking idempotency keys.");
  }
  return trimmed;
}

export function bookingPaymentIdempotencyKey(deliveryId: string): string {
  return `${PAYMENT_CREATE_KEY_PREFIX}${requireDeliveryId(deliveryId)}`;
}

export function bookingConfirmIdempotencyKey(deliveryId: string): string {
  return `${CONFIRM_BOOKING_KEY_PREFIX}${requireDeliveryId(deliveryId)}`;
}

export function bookingOperationIdempotencyKeys(deliveryId: string): {
  paymentIdempotencyKey: string;
  confirmIdempotencyKey: string;
} {
  return {
    paymentIdempotencyKey: bookingPaymentIdempotencyKey(deliveryId),
    confirmIdempotencyKey: bookingConfirmIdempotencyKey(deliveryId),
  };
}
