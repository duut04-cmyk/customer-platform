import { describe, expect, it } from "vitest";
import nextConfig, {
  APPROVED_THIRD_PARTY_CONNECT_ORIGINS,
  buildContentSecurityPolicy,
  resolveDevelopmentApiConnectOrigin,
  resolveProductionApiConnectOrigin,
} from "../../../next.config";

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
    expect(csp).toContain(
      "style-src 'self' 'unsafe-inline' https://accounts.google.com",
    );
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("allows loopback development origins for Next.js dev hydration without wildcards", () => {
    expect(nextConfig.allowedDevOrigins).toEqual(
      expect.arrayContaining(["127.0.0.1", "[::1]"]),
    );
    expect(nextConfig.allowedDevOrigins).not.toContain("*");
  });
});

describe("customer-platform CSP connect-src development scope", () => {
  it("adds the configured HTTP loopback API origin outside production only", () => {
    const csp = buildContentSecurityPolicy({
      isProduction: false,
      apiBaseUrl: "http://localhost:5001/api/v1",
    });

    expect(csp).toContain("connect-src 'self' https: http://localhost:5001;");
    expect(csp).toContain("'unsafe-eval'");
  });

  it("supports loopback IP and IPv6 API origins for local development", () => {
    expect(resolveDevelopmentApiConnectOrigin("http://127.0.0.1:5001/api/v1")).toBe(
      "http://127.0.0.1:5001",
    );
    expect(resolveDevelopmentApiConnectOrigin("http://[::1]:5001/api/v1")).toBe(
      "http://[::1]:5001",
    );
  });

  it("keeps production CSP free of HTTP loopback exceptions even if configured", () => {
    const csp = buildContentSecurityPolicy({
      isProduction: true,
      apiBaseUrl: "http://localhost:5001/api/v1",
    });

    expect(csp).not.toContain("http://localhost:5001");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toMatch(/connect-src[^;]*\shttps:(\s|;)/);
    expect(csp).toContain("connect-src 'self' https://accounts.google.com");
  });

  it("pins production connect-src to the exact configured HTTPS API origin and approved integrations", () => {
    const csp = buildContentSecurityPolicy({
      isProduction: true,
      apiBaseUrl: "https://doot-backend.onrender.com/api/v1",
    });

    expect(csp).toContain(
      "connect-src 'self' https://doot-backend.onrender.com " +
        APPROVED_THIRD_PARTY_CONNECT_ORIGINS.join(" ") +
        ";",
    );
    expect(csp).not.toContain("https://*.cashfree.com");
    expect(csp).not.toContain("https://*.cashfreepayments.com");
    expect(csp).not.toContain("https://*.google.com");
    expect(resolveProductionApiConnectOrigin("https://api.example.com/api/v1")).toBe(
      "https://api.example.com",
    );
    expect(
      resolveProductionApiConnectOrigin("http://api.example.com/api/v1"),
    ).toBeNull();
    expect(resolveProductionApiConnectOrigin("not-a-url")).toBeNull();
    expect(resolveProductionApiConnectOrigin(undefined)).toBeNull();
  });

  it("does not add a wildcard HTTPS connect source when production API URL is missing or HTTP", () => {
    for (const apiBaseUrl of [
      undefined,
      "http://api.example.com/api/v1",
      "javascript:alert(1)",
    ]) {
      const csp = buildContentSecurityPolicy({ isProduction: true, apiBaseUrl });
      expect(csp).toContain("connect-src 'self' https://accounts.google.com");
      expect(csp).not.toMatch(/connect-src[^;]*\shttps:(\s|;)/);
      expect(csp).not.toContain("http://api.example.com");
      expect(csp).not.toContain("javascript:");
    }
  });

  it.each([
    "http://example.com:5001/api/v1",
    "http://192.168.1.10:5001/api/v1",
    "https://localhost:5001/api/v1",
    "not-a-url",
    "   ",
    undefined,
  ])("does not add a non-loopback or non-HTTP development API origin: %s", (value) => {
    expect(resolveDevelopmentApiConnectOrigin(value)).toBeNull();
    const csp = buildContentSecurityPolicy({
      isProduction: false,
      apiBaseUrl: value,
    });
    expect(csp).toContain("connect-src 'self' https:;");
  });
});
