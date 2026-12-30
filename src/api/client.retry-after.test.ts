import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiClient,
  parseRetryAfterSeconds,
  resetRefreshStateForTests,
  setAccessTokenGetter,
  setSessionRefreshCallbacks,
} from "./client";

describe("parseRetryAfterSeconds", () => {
  const now = Date.parse("2027-01-01T00:00:00.000Z");

  it("parses integer seconds, including zero", () => {
    expect(parseRetryAfterSeconds("42", now)).toBe(42);
    expect(parseRetryAfterSeconds(" 15 ", now)).toBe(15);
    expect(parseRetryAfterSeconds("0", now)).toBe(0);
  });

  it("parses an HTTP date into relative seconds", () => {
    expect(parseRetryAfterSeconds("Fri, 01 Jan 2027 00:02:00 GMT", now)).toBe(120);
  });

  it("handles malformed, negative, and expired values safely", () => {
    expect(parseRetryAfterSeconds(null, now)).toBeUndefined();
    expect(parseRetryAfterSeconds("", now)).toBeUndefined();
    expect(parseRetryAfterSeconds("not a date", now)).toBeUndefined();
    expect(parseRetryAfterSeconds("-10", now)).toBeUndefined();
    expect(parseRetryAfterSeconds("Thu, 31 Dec 2026 23:59:00 GMT", now)).toBe(0);
  });
});

describe("apiClient Retry-After and public auth behavior", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    resetRefreshStateForTests();
    vi.stubGlobal("fetch", fetchMock);
    setAccessTokenGetter(() => "access-should-not-be-used");
    setSessionRefreshCallbacks({
      getRefreshToken: () => "refresh-should-not-be-used",
      setSessionTokens: vi.fn(),
      clearSession: vi.fn(),
      onAuthFailure: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAccessTokenGetter(null);
    setSessionRefreshCallbacks(null);
    vi.useRealTimers();
  });

  it("attaches parsed Retry-After metadata to 429 ApiError responses", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests. Please try again later.",
          },
        }),
        {
          status: 429,
          headers: {
            "content-type": "application/json",
            "retry-after": "42",
          },
        },
      ),
    );

    await expect(
      apiClient.post(
        "/waitlist",
        { name: "Jane Doe", email: "jane@example.com", source: "WAITLIST_PAGE" },
        { auth: false },
      ),
    ).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMIT_EXCEEDED",
      retryAfterSeconds: 42,
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBeNull();
  });

  it("keeps default credentials include and Authorization attachment for normal requests", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { ok: true } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await apiClient.get("/protected/resource");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("include");
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer access-should-not-be-used");
  });

  it("skips access-token attachment and refresh flow for auth:false requests", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required." },
        }),
        {
          status: 401,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    await expect(
      apiClient.post(
        "/waitlist",
        { name: "Jane Doe", email: "jane@example.com", source: "WAITLIST_PAGE" },
        { auth: false },
      ),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBeNull();
  });
});
