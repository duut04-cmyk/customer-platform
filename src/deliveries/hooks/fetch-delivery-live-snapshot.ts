import {
  getDelivery,
  getDriver,
  getDeliveryHistory,
  getTracking,
} from "@/api/deliveries/delivery.api";
import { ApiError } from "@/api/errors";
import {
  mapHistoryToDelivery,
  patchDeliveryFromLivePoll,
} from "../map-history-to-delivery";
import type { Delivery } from "../types";

function isRequestLifecycleError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "REQUEST_ABORTED" || error.code === "REQUEST_TIMEOUT")
  );
}

/**
 * Lightweight active-delivery refresh: detail + tracking + driver.
 * Falls back to full history when status changes or a request fails.
 * Abort signals propagate to every request and abort errors never trigger fallback requests.
 */
export async function fetchDeliveryLiveSnapshot(
  deliveryId: string,
  current: Delivery,
  signal?: AbortSignal,
): Promise<Delivery> {
  const options = signal ? { signal } : undefined;
  try {
    const [detailRes, trackingRes, driverResult] = await Promise.all([
      getDelivery(deliveryId, options),
      getTracking(deliveryId, options),
      getDriver(deliveryId, options).catch((error) => {
        if (error instanceof ApiError && error.status === 404) {
          return null;
        }
        throw error;
      }),
    ]);

    const { next, statusChanged } = patchDeliveryFromLivePoll(current, {
      backendStatus: detailRes.data.status,
      tracking: trackingRes.data.tracking,
      driverResponse: driverResult?.data ?? null,
    });

    if (statusChanged) {
      if (signal?.aborted) {
        throw new ApiError({
          status: 0,
          message: "Request was cancelled.",
          code: "REQUEST_ABORTED",
        });
      }
      const history = await getDeliveryHistory(deliveryId, options);
      return mapHistoryToDelivery(history.data);
    }

    return next;
  } catch (error) {
    if (signal?.aborted || isRequestLifecycleError(error)) {
      throw error;
    }
    const history = await getDeliveryHistory(deliveryId, options);
    return mapHistoryToDelivery(history.data);
  }
}
