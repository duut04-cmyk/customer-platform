const INTERNAL_BASE = "https://doot.internal";

/**
 * Allows only same-origin absolute-path redirects (e.g. "/deliveries/...").
 * Rejects external URLs, protocol-relative URLs, backslashes, and control chars.
 */
export function sanitizeInternalRedirect(
  raw: string | null | undefined,
  fallback: string,
): string {
  if (typeof raw !== "string") {
    return fallback;
  }
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  if (/[\\\u0000-\u001F\u007F]/.test(value)) {
    return fallback;
  }
  try {
    const resolved = new URL(value, INTERNAL_BASE);
    if (resolved.origin !== INTERNAL_BASE) {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
