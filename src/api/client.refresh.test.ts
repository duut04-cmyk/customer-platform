import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_ENDPOINTS } from "@/api/auth/auth.constants";
import {
  apiClient,
  refreshAccessTokenSingleFlight,
  resetRefreshStateForTests,
  setAccessTokenGetter,
  setSessionRefreshCallbacks,
} from "./client";

describe("apiClient refresh", () => {
  const fetchMock = vi.fn();
  let accessToken: string | null;
  let refreshToken: string | null;
  let onAuthFailure: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    resetRefreshStateForTests();
    vi.stubGlobal("fetch", fetchMock);

    accessToken = "access-old";
    refreshToken = "refresh-old";
    onAuthFailure = vi.fn();

    setAccessTokenGetter(() => accessToken);
    setSessionRefreshCallbacks({
      getRefreshToken: () => refreshToken,
      setSessionTokens: (tokens) => {
        accessToken = tokens.accessToken;
        refreshToken = tokens.refreshToken;
      },
      clearSession: () => {
        accessToken = null;
        refreshToken = null;
      },
      onAuthFailure,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    setAccessTokenGetter(null);
    setSessionRefreshCallbacks(null);
  });

  it("uses single-flight refresh for concurrent 401 responses", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(refreshSuccessResponse())
      .mockResolvedValueOnce(okJsonResponse({ success: true, data: { ok: 1 } }))
      .mockResolvedValueOnce(okJsonResponse({ success: true, data: { ok: 2 } }));

    const [first, second] = await Promise.all([
      apiClient.get<{ success: true; data: { ok: number } }>("/protected/a"),
      apiClient.get<{ success: true; data: { ok: number } }>("/protected/b"),
    ]);

    expect(first.data.ok).toBe(1);
    expect(second.data.ok).toBe(2);

    const refreshCalls = fetchMock.mock.calls.filter(
      ([url]) => typeof url === "string" && url.endsWith(AUTH_ENDPOINTS.refresh),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("retries the original request once after refresh", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(refreshSuccessResponse())
      .mockResolvedValueOnce(okJsonResponse({ success: true, data: { ok: true } }));

    const result = await apiClient.get<{ success: true; data: { ok: boolean } }>(
      "/protected/resource",
    );

    expect(result.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not loop or refresh again when the retried request still returns 401", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(refreshSuccessResponse())
      .mockResolvedValueOnce(unauthorizedResponse());

    await expect(
      apiClient.get<{ success: true }>("/protected/resource"),
    ).rejects.toMatchObject({ status: 401 });

    const refreshCalls = fetchMock.mock.calls.filter(
      ([url]) => typeof url === "string" && url.endsWith(AUTH_ENDPOINTS.refresh),
    );
    expect(refreshCalls).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("classifies timeout separately from network and cancellation errors", async () => {
    fetchMock.mockImplementationOnce(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason ?? new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    await expect(
      apiClient.get("/slow", { timeoutMs: 5 }),
    ).rejects.toMatchObject({ code: "REQUEST_TIMEOUT", status: 0 });

    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(apiClient.get("/network")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
    });

    const controller = new AbortController();
    fetchMock.mockImplementationOnce(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason ?? new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    const pending = apiClient.get("/cancelled", {
      signal: controller.signal,
      timeoutMs: 5000,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({
      code: "REQUEST_ABORTED",
      status: 0,
    });
  });

  it("does not treat a server application error as a timeout", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "BOOKING_NOT_ALLOWED", message: "Not allowed" },
        }),
        {
          status: 422,
          headers: { "content-type": "application/json" },
        },
      ),
    );
    await expect(apiClient.get("/protected/application-error")).rejects.toMatchObject({
      status: 422,
      code: "BOOKING_NOT_ALLOWED",
    });
  });

  it("clears session when refresh credentials are invalid (401)", async () => {
    setSessionRefreshCallbacks({
      getRefreshToken: () => refreshToken,
      setSessionTokens: (tokens) => {
        accessToken = tokens.accessToken;
        refreshToken = tokens.refreshToken;
      },
      clearSession: () => {
        accessToken = null;
        refreshToken = null;
      },
      onAuthFailure,
    });
    setAccessTokenGetter(() => accessToken);

    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(unauthorizedResponse());

    await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
      status: 401,
    });

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(refreshToken).toBeNull();
    expect(accessToken).toBeNull();
  });

  it.each([401, 403])(
    "clears session when refresh is definitively rejected with %i",
    async (status) => {
      fetchMock
        .mockResolvedValueOnce(unauthorizedResponse())
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ success: false, error: { message: "Rejected" } }),
            {
              status,
              headers: { "content-type": "application/json" },
            },
          ),
        );

      await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
        status: 401,
      });

      expect(onAuthFailure).toHaveBeenCalledTimes(1);
      expect(refreshToken).toBeNull();
      expect(accessToken).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );

  it("clears session when the refresh token is missing", async () => {
    refreshToken = null;
    fetchMock.mockResolvedValueOnce(unauthorizedResponse());

    await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
      status: 401,
    });

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(accessToken).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("preserves session on network failure and returns SESSION_REFRESH_UNAVAILABLE", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockRejectedValueOnce(new TypeError("fetch failed"));

    await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
      status: 503,
      code: "SESSION_REFRESH_UNAVAILABLE",
    });

    expect(onAuthFailure).not.toHaveBeenCalled();
    expect(accessToken).toBe("access-old");
    expect(refreshToken).toBe("refresh-old");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("preserves session when refresh times out", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason ?? new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const pending = refreshAccessTokenSingleFlight();
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(pending).resolves.toBe("unavailable");

    expect(onAuthFailure).not.toHaveBeenCalled();
    expect(accessToken).toBe("access-old");
    expect(refreshToken).toBe("refresh-old");
  });

  it.each([429, 500, 502, 503, 504])(
    "preserves session on transient HTTP %i refresh failure",
    async (status) => {
      fetchMock
        .mockResolvedValueOnce(unauthorizedResponse())
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ success: false, error: { message: "Temporary" } }),
            {
              status,
              headers: { "content-type": "application/json" },
            },
          ),
        );

      await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
        status: 503,
        code: "SESSION_REFRESH_UNAVAILABLE",
      });

      expect(onAuthFailure).not.toHaveBeenCalled();
      expect(accessToken).toBe("access-old");
      expect(refreshToken).toBe("refresh-old");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );

  it("clears session on a malformed successful refresh contract", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(
        okJsonResponse({
          success: true,
          data: { accessToken: "only-access" },
        }),
      );

    await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
      status: 401,
    });

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(accessToken).toBeNull();
    expect(refreshToken).toBeNull();
  });

  it("preserves session when a successful refresh response is unreadable", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(
        new Response("not-json", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    await expect(apiClient.get("/protected/resource")).rejects.toMatchObject({
      status: 503,
      code: "SESSION_REFRESH_UNAVAILABLE",
    });

    expect(onAuthFailure).not.toHaveBeenCalled();
    expect(accessToken).toBe("access-old");
    expect(refreshToken).toBe("refresh-old");
  });

  it("allows a subsequent request to refresh after a transient failure", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(unauthorizedResponse())
      .mockResolvedValueOnce(refreshSuccessResponse())
      .mockResolvedValueOnce(okJsonResponse({ success: true, data: { ok: true } }));

    await expect(apiClient.get("/protected/first")).rejects.toMatchObject({
      status: 503,
      code: "SESSION_REFRESH_UNAVAILABLE",
    });
    expect(refreshToken).toBe("refresh-old");

    const second = await apiClient.get<{ success: true; data: { ok: boolean } }>(
      "/protected/second",
    );
    expect(second.data.ok).toBe(true);
    expect(accessToken).toBe("access-new");
    expect(refreshToken).toBe("refresh-new");
  });
});

function unauthorizedResponse() {
  return new Response(
    JSON.stringify({ success: false, error: { message: "Unauthorized" } }),
    {
      status: 401,
      headers: { "content-type": "application/json" },
    },
  );
}

function refreshSuccessResponse() {
  return new Response(
    JSON.stringify({
      success: true,
      message: "Token refreshed.",
      data: {
        accessToken: "access-new",
        refreshToken: "refresh-new",
        tokenType: "Bearer",
        expiresIn: 900,
      },
    }),
    {
      status: 200,
      headers: { "content-type": "application/json" },
    },
  );
}

function okJsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}
