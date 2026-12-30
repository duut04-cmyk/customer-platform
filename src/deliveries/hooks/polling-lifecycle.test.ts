// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listDeliveries: vi.fn(),
  getDeliveryHistory: vi.fn(),
  fetchDeliveryLiveSnapshot: vi.fn(),
  mapHistoryToDelivery: vi.fn(),
  patchDeliveryFromDevSimulateAdvance: vi.fn(),
}));

vi.mock("@/api/deliveries/delivery.api", () => ({
  listDeliveries: mocks.listDeliveries,
  getDeliveryHistory: mocks.getDeliveryHistory,
}));
vi.mock("./fetch-delivery-live-snapshot", () => ({
  fetchDeliveryLiveSnapshot: mocks.fetchDeliveryLiveSnapshot,
}));
vi.mock("../map-history-to-delivery", () => ({
  mapListItemToDelivery: (item: unknown) => item,
  mapHistoryToDelivery: mocks.mapHistoryToDelivery,
  patchDeliveryFromDevSimulateAdvance: mocks.patchDeliveryFromDevSimulateAdvance,
}));

import { useDeliveriesList } from "./useDeliveriesList";
import { useDeliveryHistory } from "./useDeliveryHistory";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderHook<T>(useHook: () => T): () => T {
  let latest!: T;
  function Harness() {
    latest = useHook();
    return null;
  }
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(Harness));
  });
  return () => latest;
}

async function flushTimers(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("useDeliveriesList request lifecycle", () => {
  it("aborts in-flight requests on unmount and ignores stale responses", async () => {
    vi.useFakeTimers();
    const first = deferred<{ data: { items: Array<{ id: string }> } }>();
    const second = deferred<{ data: { items: Array<{ id: string }> } }>();
    mocks.listDeliveries
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const getLatest = renderHook(() => useDeliveriesList(50));
    await flushTimers(0);
    expect(mocks.listDeliveries).toHaveBeenCalledTimes(1);
    const firstOptions = mocks.listDeliveries.mock.calls[0]?.[1];
    expect(firstOptions.signal.aborted).toBe(false);

    let refreshPromise: Promise<void> | null = null;
    act(() => {
      refreshPromise = getLatest().refresh();
    });
    expect(firstOptions.signal.aborted).toBe(true);
    expect(mocks.listDeliveries).toHaveBeenCalledTimes(2);

    await act(async () => {
      second.resolve({ data: { items: [{ id: "fresh" }] } });
      await refreshPromise;
      first.resolve({ data: { items: [{ id: "stale" }] } });
      await Promise.resolve();
    });
    expect(getLatest().deliveries).toEqual([{ id: "fresh" }]);

    const third = deferred<{ data: { items: Array<{ id: string }> } }>();
    mocks.listDeliveries.mockReturnValueOnce(third.promise);
    act(() => {
      void getLatest().refresh();
    });
    const thirdOptions = mocks.listDeliveries.mock.calls[2]?.[1];
    expect(thirdOptions.signal.aborted).toBe(false);
    act(() => root!.unmount());
    root = null;
    expect(thirdOptions.signal.aborted).toBe(true);
  });
});

describe("useDeliveryHistory polling lifecycle", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_DELIVERY_POLL_MS = "5000";
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_DELIVERY_POLL_MS;
  });

  it("prevents overlapping polls and aborts the in-flight poll on unmount", async () => {
    vi.useFakeTimers();
    const initial = deferred<{ data: unknown }>();
    const poll = deferred<{ id: string; status: string }>();
    mocks.getDeliveryHistory.mockReturnValueOnce(initial.promise);
    mocks.mapHistoryToDelivery.mockReturnValueOnce({
      id: "d1",
      status: "in_transit",
    });
    mocks.fetchDeliveryLiveSnapshot.mockReturnValueOnce(poll.promise);

    const getLatest = renderHook(() =>
      useDeliveryHistory("d1", { pollWhenActive: true }),
    );
    await flushTimers(0);
    expect(mocks.getDeliveryHistory).toHaveBeenCalledTimes(1);
    const initialSignal = mocks.getDeliveryHistory.mock.calls[0]?.[1]?.signal;
    expect(initialSignal).toBeInstanceOf(AbortSignal);

    await act(async () => {
      initial.resolve({ data: { initial: true } });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(getLatest().delivery?.status).toBe("in_transit");

    await flushTimers(5000);
    expect(mocks.fetchDeliveryLiveSnapshot).toHaveBeenCalledTimes(1);
    const pollSignal = mocks.fetchDeliveryLiveSnapshot.mock.calls[0]?.[2];
    expect(pollSignal).toBeInstanceOf(AbortSignal);

    // A second interval while the first poll is pending must be skipped.
    await flushTimers(5000);
    expect(mocks.fetchDeliveryLiveSnapshot).toHaveBeenCalledTimes(1);

    act(() => root!.unmount());
    root = null;
    expect(pollSignal.aborted).toBe(true);
    await act(async () => {
      poll.resolve({ id: "d1", status: "delivered" });
      await Promise.resolve();
    });
  });

  it("aborts initial fetch when unmounted", async () => {
    vi.useFakeTimers();
    const initial = deferred<{ data: unknown }>();
    mocks.getDeliveryHistory.mockReturnValueOnce(initial.promise);
    renderHook(() => useDeliveryHistory("d1", { pollWhenActive: true }));
    await flushTimers(0);
    const signal = mocks.getDeliveryHistory.mock.calls[0]?.[1]?.signal;
    expect(signal.aborted).toBe(false);
    act(() => root!.unmount());
    root = null;
    expect(signal.aborted).toBe(true);
  });
});
