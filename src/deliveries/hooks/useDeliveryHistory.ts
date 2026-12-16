"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDeliveryHistory } from "@/api/deliveries/delivery.api";
import { ApiError } from "@/api/errors";
import type { BackendDeliveryStatus } from "@/api/deliveries/delivery.types";
import {
  mapHistoryToDelivery,
  patchDeliveryFromDevSimulateAdvance,
} from "../map-history-to-delivery";
import type { Delivery } from "../types";
import { getDeliveryHistoryPollMs } from "./delivery-poll-config";
import { fetchDeliveryLiveSnapshot } from "./fetch-delivery-live-snapshot";

type UseDeliveryHistoryResult = {
  delivery: Delivery | null;
  loading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /** After dev/advance: patch status locally, then refresh map/driver via lightweight APIs only. */
  applyDevSimulateAdvance: (backendStatus: BackendDeliveryStatus) => Promise<void>;
};

type FetchMode = "initial" | "background";

type FetchOptions = {
  forceFull?: boolean;
};

function isAbortError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "REQUEST_ABORTED";
}

export function useDeliveryHistory(
  deliveryId: string,
  options?: { pollWhenActive?: boolean },
): UseDeliveryHistoryResult {
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const isInitialLoadRef = useRef(true);
  const deliveryRef = useRef<Delivery | null>(null);
  const requestSeqRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    deliveryRef.current = delivery;
  }, [delivery]);

  const fetchHistory = useCallback(
    async (mode: FetchMode = "background", fetchOptions?: FetchOptions) => {
      const controller = new AbortController();
      controllerRef.current?.abort();
      controllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      const isStale = () =>
        !mountedRef.current ||
        seq !== requestSeqRef.current ||
        controller.signal.aborted;

      if (mode === "initial") {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        const useLiveSnapshot =
          mode === "background" &&
          !fetchOptions?.forceFull &&
          deliveryRef.current != null;

        if (useLiveSnapshot && deliveryRef.current) {
          const updated = await fetchDeliveryLiveSnapshot(
            deliveryId,
            deliveryRef.current,
            controller.signal,
          );
          if (isStale()) return;
          setDelivery(updated);
          setError(null);
        } else {
          const response = await getDeliveryHistory(deliveryId, {
            signal: controller.signal,
          });
          if (isStale()) return;
          setDelivery(mapHistoryToDelivery(response.data));
          setError(null);
        }
      } catch (err) {
        if (isStale() || isAbortError(err)) return;
        if (mode === "initial") {
          if (err instanceof ApiError && err.status === 404) {
            setError("Delivery not found.");
          } else {
            setError(
              err instanceof Error ? err.message : "Unable to load delivery details.",
            );
          }
          setDelivery(null);
        }
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        if (!isStale()) {
          if (mode === "initial") {
            setLoading(false);
            isInitialLoadRef.current = false;
          } else {
            setIsRefreshing(false);
          }
        }
      }
    },
    [deliveryId],
  );

  useEffect(() => {
    mountedRef.current = true;
    isInitialLoadRef.current = true;
    const timer = window.setTimeout(() => {
      void fetchHistory("initial");
    }, 0);
    return () => {
      mountedRef.current = false;
      requestSeqRef.current += 1;
      window.clearTimeout(timer);
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [fetchHistory]);

  useEffect(() => {
    if (!options?.pollWhenActive || !delivery) return undefined;

    const backendStatus = delivery.status;
    const shouldPoll =
      backendStatus !== "delivered" &&
      backendStatus !== "cancelled" &&
      backendStatus !== "failed";

    if (!shouldPoll) return undefined;

    const intervalId = window.setInterval(() => {
      if (isInitialLoadRef.current || controllerRef.current) return;
      void fetchHistory("background");
    }, getDeliveryHistoryPollMs());

    return () => window.clearInterval(intervalId);
  }, [delivery, fetchHistory, options?.pollWhenActive]);

  const refresh = useCallback(async () => {
    await fetchHistory(isInitialLoadRef.current ? "initial" : "background", {
      forceFull: true,
    });
  }, [fetchHistory]);

  const applyDevSimulateAdvance = useCallback(
    async (backendStatus: BackendDeliveryStatus) => {
      const current = deliveryRef.current;
      if (!current) return;

      const patched = patchDeliveryFromDevSimulateAdvance(current, backendStatus);
      setDelivery(patched);
      setIsRefreshing(true);

      const controller = new AbortController();
      controllerRef.current?.abort();
      controllerRef.current = controller;
      const seq = ++requestSeqRef.current;
      const isStale = () =>
        !mountedRef.current ||
        seq !== requestSeqRef.current ||
        controller.signal.aborted;

      try {
        const updated = await fetchDeliveryLiveSnapshot(
          deliveryId,
          patched,
          controller.signal,
        );
        if (isStale()) return;
        setDelivery(updated);
        setError(null);
      } catch (err) {
        if (isStale() || isAbortError(err)) return;
        // Keep status patch; poll will reconcile later.
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        if (mountedRef.current && seq === requestSeqRef.current) {
          setIsRefreshing(false);
        }
      }
    },
    [deliveryId],
  );

  return {
    delivery,
    loading,
    isRefreshing,
    error,
    refresh,
    applyDevSimulateAdvance,
  };
}
