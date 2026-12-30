import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRefreshStateForTests } from "@/api/client";
import { ApiError } from "@/api/errors";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setSessionTokens,
} from "@/auth/session";
import { sameOriginJsonPost } from "./same-origin-client";

describe("sameOriginJsonPost", () => {
  beforeEach(() => {
    clearSession();
    resetRefreshStateForTests();
    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ success: true, data: { ok: true } }),
      }),
    );
  });

  it("refreshes via unified single-flight and retries once on 401", async () => {
    setSessionTokens({ accessToken: "expired", refreshToken: "refresh-1" });

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Unauthorized" } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () =>
          JSON.stringify({
            success: true,
            data: { accessToken: "fresh", refreshToken: "refresh-2" },
          }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ success: true, data: { token: "x" } }),
      } as Response);
    vi.stubGlobal("fetch", fetchMock);

    const result = await sameOriginJsonPost<{
      success: boolean;
      data: { token: string };
    }>("/api/package-photos/presign", {
      uploadBatchId: "11111111-1111-4111-8111-111111111111",
      mimeType: "image/jpeg",
      fileSizeBytes: 100,
    });

    expect(result.data.token).toBe("x");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not refresh again when the retried request still returns 401", async () => {
    setSessionTokens({ accessToken: "expired", refreshToken: "refresh-1" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Unauthorized" } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () =>
          JSON.stringify({
            success: true,
            data: { accessToken: "fresh", refreshToken: "refresh-2" },
          }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Unauthorized" } }),
      } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(sameOriginJsonPost("/api/test", { a: 1 })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("throws when no session is available", async () => {
    await expect(
      sameOriginJsonPost("/api/package-photos/presign", {}),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("uses existing access token without refresh", async () => {
    setAccessToken("valid-access");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => JSON.stringify({ success: true, data: { ok: true } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    await sameOriginJsonPost("/api/test", { a: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("preserves session and throws 503 when refresh is temporarily unavailable", async () => {
    setSessionTokens({ accessToken: "expired", refreshToken: "refresh-1" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Unauthorized" } }),
      } as Response)
      .mockRejectedValueOnce(new TypeError("network down"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(sameOriginJsonPost("/api/test", { a: 1 })).rejects.toMatchObject({
      status: 503,
      code: "SESSION_REFRESH_UNAVAILABLE",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBe("expired");
    expect(getRefreshToken()).toBe("refresh-1");
  });

  it("clears session when refresh credentials are invalid", async () => {
    setSessionTokens({ accessToken: "expired", refreshToken: "refresh-1" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Unauthorized" } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ "content-type": "application/json" }),
        text: async () => JSON.stringify({ error: { message: "Rejected" } }),
      } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(sameOriginJsonPost("/api/test", { a: 1 })).rejects.toMatchObject({
      status: 401,
    });

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
