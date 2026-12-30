import type { NextConfig } from "next";

const LOCAL_DEVELOPMENT_API_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "[::1]",
  "::1",
]);

/**
 * Next.js 16 blocks HMR/dev resources from origins outside its default
 * localhost allowlist. Allow loopback hosts used for local development so
 * http://127.0.0.1:3000 hydrates the same way as http://localhost:3000.
 * `allowedDevOrigins` is only consulted by the development server.
 */
const LOCAL_DEVELOPMENT_ALLOWED_ORIGINS = ["127.0.0.1", "[::1]"];

/**
 * Exact third-party origins required by browser features already present in
 * the app (Google Identity/Maps and Cashfree hosted checkout). Keep this list
 * explicit: production CSP must not rely on scheme-wide or subdomain wildcards
 * for API connections.
 */
export const APPROVED_THIRD_PARTY_CONNECT_ORIGINS = [
  "https://accounts.google.com",
  "https://maps.googleapis.com",
  "https://maps.gstatic.com",
  "https://api.cashfree.com",
  "https://sandbox.cashfree.com",
  "https://payments.cashfree.com",
  "https://payments-test.cashfree.com",
  "https://sdk.cashfree.com",
] as const;

const CASHFREE_CONNECT_ORIGINS = [
  "https://api.cashfree.com",
  "https://sandbox.cashfree.com",
  "https://payments.cashfree.com",
  "https://payments-test.cashfree.com",
  "https://sdk.cashfree.com",
] as const;

/**
 * Returns the configured HTTP API origin only when it points at a local loopback
 * host. Callers must further restrict this to non-production environments.
 */
export function resolveDevelopmentApiConnectOrigin(
  apiBaseUrl: string | undefined,
): string | null {
  const trimmed = apiBaseUrl?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== "http:" ||
      !LOCAL_DEVELOPMENT_API_HOSTNAMES.has(parsed.hostname)
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Returns the configured HTTPS API origin for production connect-src. HTTP,
 * credentials-bearing, malformed, or non-URL values are rejected so production
 * never falls back to a scheme-wide wildcard.
 */
export function resolveProductionApiConnectOrigin(
  apiBaseUrl: string | undefined,
): string | null {
  const trimmed = apiBaseUrl?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || !parsed.hostname) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy(options: {
  isProduction: boolean;
  apiBaseUrl?: string;
}): string {
  const connectSrc = ["'self'"];
  if (options.isProduction) {
    const productionConnectOrigin = resolveProductionApiConnectOrigin(
      options.apiBaseUrl,
    );
    if (productionConnectOrigin) {
      connectSrc.push(productionConnectOrigin);
    }
    connectSrc.push(...APPROVED_THIRD_PARTY_CONNECT_ORIGINS);
  } else {
    // Local development may use arbitrary HTTPS services and loopback HTTP.
    connectSrc.push("https:");
    const developmentConnectOrigin = resolveDevelopmentApiConnectOrigin(
      options.apiBaseUrl,
    );
    if (developmentConnectOrigin) {
      connectSrc.push(developmentConnectOrigin);
    }
  }

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    `form-action 'self' ${CASHFREE_CONNECT_ORIGINS.join(" ")}`,
    [
      "script-src 'self' 'unsafe-inline'",
      "https://maps.googleapis.com",
      "https://accounts.google.com",
      ...CASHFREE_CONNECT_ORIGINS,
      ...(options.isProduction ? [] : ["'unsafe-eval'"]),
    ].join(" "),
    "style-src 'self' 'unsafe-inline' https://accounts.google.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    `frame-src 'self' https://www.google.com https://maps.google.com ${CASHFREE_CONNECT_ORIGINS.join(" ")}`,
    "worker-src 'self' blob:",
  ].join("; ");
}

const isProduction = process.env.NODE_ENV === "production";

const contentSecurityPolicy = buildContentSecurityPolicy({
  isProduction,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
});

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: LOCAL_DEVELOPMENT_ALLOWED_ORIGINS,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
