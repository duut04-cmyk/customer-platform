"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listDeliveries } from "@/api/deliveries/delivery.api";
import { ApiError } from "@/api/errors";
import { mapListItemToDelivery } from "../map-history-to-delivery";
import type { Delivery } from "../types";

type UseDeliveriesListResult = {
  deliveries: Delivery[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

function isAbortedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "REQUEST_ABORTED";
}

export function useDeliveriesList(limit = 50): UseDeliveriesListResult {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  const fetchList = useCallback(async () => {
    const controller = new AbortController();
    controllerRef.current?.abort();
    controllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    try {
      const response = await listDeliveries(
        { page: 1, limit },
        { signal: controller.signal },
      );
      if (!mountedRef.current || seq !== requestSeqRef.current || controller.signal.aborted) {
        return;
      }
      setDeliveries(response.data.items.map(mapListItemToDelivery));
      setError(null);
    } catch (err) {
      if (
        !mountedRef.current ||
        seq !== requestSeqRef.current ||
        controller.signal.aborted ||
        isAbortedError(err)
      ) {
        return;
      }
      setDeliveries([]);
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to load deliveries.",
      );
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      if (mountedRef.current && seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [limit]);

  useEffect(() => {
    mountedRef.current = true;
    const timer = window.setTimeout(() => {
      void fetchList();
    }, 0);
    return () => {
      mountedRef.current = false;
      requestSeqRef.current += 1;
      window.clearTimeout(timer);
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [fetchList]);

  return { deliveries, loading, error, refresh: fetchList };
}
