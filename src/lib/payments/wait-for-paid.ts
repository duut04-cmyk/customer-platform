import { getPaymentForDelivery } from "@/api/payments";
import type { CustomerPaymentDto } from "@/api/payments";
import { ApiError } from "@/api/errors";

function cancelledError(): ApiError {
  return new ApiError({
    status: 0,
    message: "Payment verification was cancelled.",
    code: "PAYMENT_VERIFICATION_ABORTED",
  });
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(cancelledError());
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(cancelledError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export type WaitForPaidOptions = {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
};

export async function waitForPaymentPaid(
  deliveryId: string,
  options: WaitForPaidOptions = {},
): Promise<CustomerPaymentDto> {
  const timeoutMs = options.timeoutMs ?? 180_000;
  const intervalMs = options.intervalMs ?? 2_500;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (options.signal?.aborted) {
      throw cancelledError();
    }

    let response;
    try {
      response = await getPaymentForDelivery(
        deliveryId,
        options.signal ? { signal: options.signal } : undefined,
      );
    } catch (error) {
      if (options.signal?.aborted) {
        throw cancelledError();
      }
      throw error;
    }
    const payment = response.data.payment;

    if (payment.status === "PAID") {
      return payment;
    }
    if (payment.status === "FAILED") {
      throw new ApiError({
        status: 422,
        message: "Payment failed. Please try again or use another method.",
        code: "PAYMENT_FAILED",
      });
    }

    if (options.signal?.aborted) {
      throw cancelledError();
    }
    await sleep(intervalMs, options.signal);
  }

  throw new ApiError({
    status: 408,
    message:
      "Payment is still processing. If you completed payment, refresh this page or check your delivery shortly.",
    code: "PAYMENT_VERIFICATION_TIMEOUT",
  });
}
