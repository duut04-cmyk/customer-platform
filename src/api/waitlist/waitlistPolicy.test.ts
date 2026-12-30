import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchWaitlistPolicy,
  getStaticWaitlistPolicySnapshot,
  loadWaitlistPolicySnapshot,
  parseWaitlistPolicyResponse,
} from "./waitlistPolicy";

const validPolicyResponse = {
  success: true,
  data: {
    timeZone: "Asia/Kolkata",
    launchAt: "2027-01-12T18:30:00.000Z",
    registrationCutoffAt: "2027-01-12T18:29:59.000Z",
    promotionStartsAt: "2027-01-12T18:30:00.000Z",
    promotionEndsAt: "2027-04-12T18:30:00.000Z",
    promotionFeePercent: 5,
    regularPlatformFeeDefaultPercent: 10,
    gstPercent: 18,
    display: {
      launchDate: "January 13, 2027",
      launchDateTimeIst: "January 13, 2027, 00:00:00 IST",
      cutoffDateTimeIst: "January 12, 2027, 23:59:59 IST",
      promotionPeriodIst: "January 13, 2027 through April 12, 2027 inclusive IST",
    },
  },
};

describe("waitlist policy API client", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the canonical policy without auth or browser cookies", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(validPolicyResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(fetchWaitlistPolicy()).resolves.toEqual(validPolicyResponse.data);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toMatch(/\/api\/v1\/waitlist\/policy$/);
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("omit");
    expect(new Headers(init.headers).get("Authorization")).toBeNull();
  });

  it.each([
    ["missing success", { data: validPolicyResponse.data }],
    ["false success", { ...validPolicyResponse, success: false }],
    [
      "unknown data field",
      { ...validPolicyResponse, data: { ...validPolicyResponse.data, extra: true } },
    ],
    [
      "missing display",
      {
        ...validPolicyResponse,
        data: { ...validPolicyResponse.data, display: undefined },
      },
    ],
    [
      "invalid timestamp",
      {
        ...validPolicyResponse,
        data: { ...validPolicyResponse.data, launchAt: "not-a-date" },
      },
    ],
    [
      "invalid fee",
      {
        ...validPolicyResponse,
        data: { ...validPolicyResponse.data, promotionFeePercent: "5" },
      },
    ],
  ])("rejects malformed policy response: %s", (_label, value) => {
    expect(() => parseWaitlistPolicyResponse(value)).toThrow();
  });

  it("falls back explicitly to static SSR copy when backend policy retrieval fails", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("backend unavailable"));
    await expect(loadWaitlistPolicySnapshot(fetcher)).resolves.toEqual({
      policy: getStaticWaitlistPolicySnapshot(),
      source: "fallback",
    });
    expect(getStaticWaitlistPolicySnapshot()).toMatchObject({
      launchAt: "2027-01-12T18:30:00.000Z",
      registrationCutoffAt: "2027-01-12T18:29:59.000Z",
      promotionStartsAt: "2027-01-12T18:30:00.000Z",
      promotionEndsAt: "2027-04-12T18:30:00.000Z",
      promotionFeePercent: 5,
      regularPlatformFeeDefaultPercent: 10,
      gstPercent: 18,
      display: {
        launchDate: "January 13, 2027",
        launchDateTimeIst: "January 13, 2027, 00:00:00 IST",
        cutoffDateTimeIst: "January 12, 2027, 23:59:59 IST",
        promotionPeriodIst: "January 13, 2027 through April 12, 2027 inclusive IST",
      },
    });
  });

  it("uses parsed backend policy when retrieval succeeds", async () => {
    const policy = parseWaitlistPolicyResponse(validPolicyResponse);
    await expect(loadWaitlistPolicySnapshot(async () => policy)).resolves.toEqual({
      policy,
      source: "backend",
    });
  });
});
