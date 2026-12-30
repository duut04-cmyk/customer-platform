import { describe, expect, it } from "vitest";
import { sanitizeInternalRedirect } from "./redirects";
import { isValidUuid, requireUuid } from "./uuid";

describe("sanitizeInternalRedirect", () => {
  const fallback = "/dashboard";

  it("allows internal paths with query and hash", () => {
    expect(sanitizeInternalRedirect("/deliveries/abc/tracking?x=1#top", fallback)).toBe(
      "/deliveries/abc/tracking?x=1#top",
    );
    expect(sanitizeInternalRedirect(" /create-delivery ", fallback)).toBe(
      "/create-delivery",
    );
  });

  it.each([
    "https://evil.example",
    "http://evil.example/path",
    "//evil.example/path",
    "/\\evil.example",
    "javascript:alert(1)",
    "/ok\r\nSet-Cookie: x=1",
    "",
    undefined,
    null,
  ])("rejects unsafe redirect target %s", (target) => {
    expect(sanitizeInternalRedirect(target as string | null | undefined, fallback)).toBe(
      fallback,
    );
  });
});

describe("UUID validation", () => {
  it("accepts UUID-shaped ids and rejects traversal or malformed values", () => {
    expect(isValidUuid("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isValidUuid("../admin")).toBe(false);
    expect(isValidUuid("00000000-0000-4000-8000-000000000001/extra")).toBe(false);
    expect(requireUuid(" 00000000-0000-4000-8000-000000000001 ", "id")).toBe(
      "00000000-0000-4000-8000-000000000001",
    );
    expect(() => requireUuid("not-a-uuid", "id")).toThrow(/Invalid UUID/);
  });
});
