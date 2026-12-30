import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetRefreshStateForTests,
  setAccessTokenGetter,
  setSessionRefreshCallbacks,
} from "../client";
import { registerWaitlist } from "./waitlist.api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const requestBody = {
  name: "Jane Doe",
  email: "jane@example.com",
  source: "WAITLIST_PAGE" as const,
};

describe("public waitlist registration HTTP boundary", () => {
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
  });

  it("posts public registration with credentials omitted and no Authorization header", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: true,
          data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
          message: "You're on the waitlist.",
        },
        201,
      ),
    );

    await expect(registerWaitlist(requestBody)).resolves.toEqual({
      success: true,
      data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
      message: "You're on the waitlist.",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toMatch(/\/api\/v1\/waitlist$/);
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("omit");
    expect(new Headers(init.headers).get("Authorization")).toBeNull();
    expect(JSON.parse(String(init.body))).toEqual(requestBody);
  });

  it("accepts a valid duplicate response over HTTP 200", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: true,
          data: { status: "ALREADY_REGISTERED", confirmationEmail: "NOT_SENT" },
          message: "This email is already registered.",
        },
        200,
      ),
    );

    await expect(registerWaitlist(requestBody)).resolves.toMatchObject({
      data: { status: "ALREADY_REGISTERED", confirmationEmail: "NOT_SENT" },
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("omit");
  });

  it("rejects malformed JSON from a successful HTTP status without returning success", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("not-json", {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(registerWaitlist(requestBody)).rejects.toMatchObject({
      status: 201,
      message: "Server returned invalid JSON.",
    });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.credentials).toBe("omit");
  });

  it("rejects an unexpected successful HTTP status with an invalid body", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: true,
          data: { status: "REGISTERED", confirmationEmail: "SENT" },
          message: "Contradictory body.",
        },
        201,
      ),
    );

    await expect(registerWaitlist(requestBody)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_WAITLIST_RESPONSE",
      message: "Waitlist registration response was invalid.",
    });
  });
});
