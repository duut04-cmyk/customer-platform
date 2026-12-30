import { confirmDelivery } from "@/api/deliveries";
import type { CustomerBookingConfirmationState } from "@/api/deliveries/delivery.types";
import { createPaymentForDelivery } from "@/api/payments";
import { ApiError } from "@/api/errors";
import { isCashfreeCheckoutEnabled } from "@/config/payment-env";
import { bookingOperationIdempotencyKeys } from "./booking-idempotency";
import { rememberCheckoutDeliveryId } from "./checkout-delivery-id";
import { openCashfreeCheckout } from "./open-cashfree-checkout";
import { requiresCashfreeCheckout } from "./payment-checkout";
import { waitForPaymentPaid } from "./wait-for-paid";

export type BookingPaymentPhase =
  "creating_payment" | "opening_checkout" | "awaiting_payment" | "confirming_booking";

export type CompleteBookingResult = {
  deliveryReference?: string;
  deliveryStatus?: string;
  confirmationState: CustomerBookingConfirmationState;
  customerMessage: string | null;
  assignedCourierName: string | null;
  awbCode: string | null;
  bookingStatus: string;
};

export async function completeBookingWithPayment(input: {
  deliveryId: string;
  onPhase?: (phase: BookingPaymentPhase) => void;
  paymentIdempotencyKey?: string;
  confirmIdempotencyKey?: string;
  signal?: AbortSignal;
}): Promise<CompleteBookingResult> {
  const stableKeys = bookingOperationIdempotencyKeys(input.deliveryId);
  const paymentKey = input.paymentIdempotencyKey ?? stableKeys.paymentIdempotencyKey;
  const confirmKey = input.confirmIdempotencyKey ?? stableKeys.confirmIdempotencyKey;

  input.onPhase?.("creating_payment");
  const paymentResponse = input.signal
    ? await createPaymentForDelivery(input.deliveryId, paymentKey, {
        signal: input.signal,
      })
    : await createPaymentForDelivery(input.deliveryId, paymentKey);
  const payment = paymentResponse.data.payment;

  if (requiresCashfreeCheckout(payment)) {
    rememberCheckoutDeliveryId(input.deliveryId);
    input.onPhase?.("opening_checkout");
    await openCashfreeCheckout(payment.paymentSessionId!);
    input.onPhase?.("awaiting_payment");
    await waitForPaymentPaid(
      input.deliveryId,
      input.signal ? { signal: input.signal } : undefined,
    );
  } else if (payment.gateway === "CASHFREE" && payment.status !== "PAID") {
    if (isCashfreeCheckoutEnabled() && !payment.paymentSessionId) {
      throw new ApiError({
        status: 502,
        message: "Cashfree checkout session was not returned by the server.",
        code: "PAYMENT_SESSION_MISSING",
      });
    }
  }

  input.onPhase?.("confirming_booking");
  const confirmed = input.signal
    ? await confirmDelivery(input.deliveryId, confirmKey, { signal: input.signal })
    : await confirmDelivery(input.deliveryId, confirmKey);
  const booking = confirmed.data.booking;
  const confirmationState: CustomerBookingConfirmationState =
    booking.confirmationState ??
    (booking.status === "BOOKED"
      ? "CONFIRMED"
      : booking.status === "HOLD"
        ? "UNDER_REVIEW"
        : "CONFIRMING");

  return {
    deliveryReference: confirmed.data.delivery.reference,
    deliveryStatus: confirmed.data.delivery.status,
    confirmationState,
    customerMessage: booking.customerMessage ?? null,
    assignedCourierName: booking.assignedCourierName ?? null,
    awbCode: booking.awbCode ?? null,
    bookingStatus: booking.status,
  };
}
