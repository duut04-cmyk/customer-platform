import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("customer-platform security headers", () => {
  it("configures CSP with frame-ancestors none, Referrer-Policy, and HSTS", async () => {
    const rules = await nextConfig.headers!();
    expect(rules[0]?.source).toBe("/:path*");
    const headers = new Map(
      (rules[0]?.headers ?? []).map((header) => [header.key, header.value]),
    );

    const csp = headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
  });
});
