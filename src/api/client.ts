import { getApiBaseUrl } from "@/config/env";
import { AUTH_ENDPOINTS } from "@/api/auth/auth.constants";
import { ApiError, normalizeApiError } from "./errors";

export type ApiClientRequestOptions = {
  headers?: Record<string, string>;
  /** When false, skip Authorization header even if a token is available. */
  auth?: boolean;
  /** Per-request Fetch credentials mode. Defaults to "include". */
  credentials?: RequestCredentials;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Internal: prevents infinite retry loops. */
  _retry?: boolean;
};

type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

type RequestContext = ApiClientRequestOptions & {
  method: HttpMethod;
  path: string;
  body?: unknown;
};

const DEFAULT_TIMEOUT_MS = 30_000;
const REFRESH_TIMEOUT_MS = 15_000;

let accessTokenGetter: (() => string | null) | null = null;

type SessionRefreshCallbacks = {
  getRefreshToken: () => string | null;
  setSessionTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
  clearSession: () => void;
  onAuthFailure: () => void;
};

let sessionCallbacks: SessionRefreshCallbacks | null = null;
let refreshInFlight: Promise<RefreshAccessTokenOutcome> | null = null;

export type RefreshAccessTokenOutcome = "refreshed" | "invalid" | "unavailable";

const REFRESH_INVALID_STATUSES = new Set([400, 401, 403, 404, 422]);

/** Register a getter for the short-lived access token (in-memory session layer). */
export function setAccessTokenGetter(getter: (() => string | null) | null) {
  accessTokenGetter = getter;
}

/** Register session callbacks used for token refresh without circular imports. */
export function setSessionRefreshCallbacks(callbacks: SessionRefreshCallbacks | null) {
  sessionCallbacks = callbacks;
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function mergeAbortSignals(signals: AbortSignal[]): AbortSignal {
  if (signals.length === 1) {
    return signals[0]!;
  }
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener("abort", () => controller.abort(signal.reason), {
      once: true,
    });
  }
  return controller.signal;
}

/**
 * Parses HTTP Retry-After (integer seconds or HTTP date) into a non-negative
 * delay in seconds. Missing, malformed, or negative values return undefined.
 */
export function parseRetryAfterSeconds(
  headerValue: string | null,
  nowMs: number = Date.now(),
): number | undefined {
  const raw = headerValue?.trim();
  if (!raw) {
    return undefined;
  }

  if (/^-?\d+$/.test(raw)) {
    const seconds = Number(raw);
    if (!Number.isFinite(seconds) || seconds < 0) {
      return undefined;
    }
    return Math.floor(seconds);
  }

  const parsedDateMs = Date.parse(raw);
  if (!Number.isFinite(parsedDateMs)) {
    return undefined;
  }
  const remainingSeconds = Math.ceil((parsedDateMs - nowMs) / 1000);
  return remainingSeconds > 0 ? remainingSeconds : 0;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const text = await response.text();

  if (!text) {
    return null;
  }

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new ApiError({
        status: response.status,
        message: "Server returned invalid JSON.",
      });
    }
  }

  return text;
}

function handleAuthFailure() {
  sessionCallbacks?.clearSession();
  sessionCallbacks?.onAuthFailure();
}

function invalidRefreshOutcome(): RefreshAccessTokenOutcome {
  handleAuthFailure();
  return "invalid";
}

async function refreshAccessTokenOnce(): Promise<RefreshAccessTokenOutcome> {
  if (!sessionCallbacks) {
    return "invalid";
  }

  const refreshToken = sessionCallbacks.getRefreshToken();
  if (!refreshToken) {
    return invalidRefreshOutcome();
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort(new DOMException("Request timed out.", "TimeoutError"));
  }, REFRESH_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(buildUrl(AUTH_ENDPOINTS.refresh), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
      credentials: "include",
      signal: timeoutController.signal,
    });
  } catch {
    // Network, DNS, timeout, or cancellation: token validity is unknown, so
    // preserve the existing session instead of forcing a logout.
    return "unavailable";
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    // Definitive rejection clears the session. Rate limits and 5xx/upstream
    // failures are transient and must preserve existing tokens.
    return REFRESH_INVALID_STATUSES.has(response.status)
      ? invalidRefreshOutcome()
      : "unavailable";
  }

  let parsedBody: unknown;
  try {
    parsedBody = await parseResponseBody(response);
  } catch {
    // Unreadable upstream success response: token validity cannot be
    // established, so keep the session for a later independent attempt.
    return "unavailable";
  }

  const parsed =
    parsedBody && typeof parsedBody === "object"
      ? (parsedBody as {
          success?: unknown;
          data?: { accessToken?: unknown; refreshToken?: unknown };
        })
      : null;

  if (parsed?.success === false) {
    return invalidRefreshOutcome();
  }

  const accessToken = parsed?.data?.accessToken;
  const nextRefreshToken = parsed?.data?.refreshToken;

  if (
    typeof accessToken !== "string" ||
    accessToken.length === 0 ||
    typeof nextRefreshToken !== "string" ||
    nextRefreshToken.length === 0
  ) {
    // A 2xx response violating the expected token contract is not a transient
    // transport failure; treat it as an invalid authentication response.
    return invalidRefreshOutcome();
  }

  sessionCallbacks.setSessionTokens({
    accessToken,
    refreshToken: nextRefreshToken,
  });

  return "refreshed";
}

/** Single-flight token refresh shared by apiClient and same-origin BFF calls. */
export function refreshAccessTokenSingleFlight(): Promise<RefreshAccessTokenOutcome> {
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessTokenOnce()
      .catch((): RefreshAccessTokenOutcome => "unavailable")
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

function isErrorWithName(error: unknown, names: string[]): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    names.includes(String((error as { name?: unknown }).name))
  );
}

function classifyFetchFailure(
  error: unknown,
  input: { timedOut: boolean; callerAborted: boolean },
): ApiError {
  if (input.timedOut || isErrorWithName(error, ["TimeoutError"])) {
    return new ApiError({
      status: 0,
      message: "Request timed out.",
      code: "REQUEST_TIMEOUT",
    });
  }
  if (input.callerAborted || isErrorWithName(error, ["AbortError"])) {
    return new ApiError({
      status: 0,
      message: "Request was cancelled.",
      code: "REQUEST_ABORTED",
    });
  }
  return new ApiError({
    status: 0,
    message: "Network request failed.",
    code: "NETWORK_ERROR",
  });
}

async function request<T>(context: RequestContext): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...context.headers,
  };

  const useAuth = context.auth !== false;
  if (useAuth && accessTokenGetter) {
    const token = accessTokenGetter();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let body: BodyInit | undefined;
  if (context.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(context.body);
  }

  const timeoutMs = context.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort(new DOMException("Request timed out.", "TimeoutError"));
  }, timeoutMs);

  const signals = [timeoutController.signal];
  if (context.signal) {
    signals.push(context.signal);
  }
  const signal = mergeAbortSignals(signals);

  let response: Response;
  try {
    response = await fetch(buildUrl(context.path), {
      method: context.method,
      headers,
      body,
      credentials: context.credentials ?? "include",
      signal,
    });
  } catch (error) {
    throw classifyFetchFailure(error, {
      timedOut: timeoutController.signal.aborted,
      callerAborted: context.signal?.aborted === true,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const parsedBody = await parseResponseBody(response);

  const canAttemptRefresh =
    response.status === 401 &&
    useAuth &&
    !context._retry &&
    context.path !== AUTH_ENDPOINTS.refresh &&
    context.path !== AUTH_ENDPOINTS.login &&
    context.path !== AUTH_ENDPOINTS.logout;

  if (canAttemptRefresh) {
    if (context.signal?.aborted) {
      throw new ApiError({
        status: 0,
        message: "Request was cancelled.",
        code: "REQUEST_ABORTED",
      });
    }
    const outcome = await refreshAccessTokenSingleFlight();
    if (context.signal?.aborted) {
      throw new ApiError({
        status: 0,
        message: "Request was cancelled.",
        code: "REQUEST_ABORTED",
      });
    }
    if (outcome === "refreshed") {
      return request<T>({ ...context, _retry: true });
    }
    if (outcome === "unavailable") {
      throw new ApiError({
        status: 503,
        message: "We couldn't refresh your session right now. Please try again.",
        code: "SESSION_REFRESH_UNAVAILABLE",
      });
    }
  }

  if (!response.ok) {
    throw normalizeApiError(
      response.status,
      parsedBody,
      `Request failed with status ${response.status}.`,
      {
        retryAfterSeconds: parseRetryAfterSeconds(response.headers.get("retry-after")),
      },
    );
  }

  return parsedBody as T;
}

export const apiClient = {
  get<T>(path: string, options?: ApiClientRequestOptions) {
    return request<T>({ ...options, method: "GET", path });
  },
  post<T>(path: string, body?: unknown, options?: ApiClientRequestOptions) {
    return request<T>({ ...options, method: "POST", path, body });
  },
  patch<T>(path: string, body?: unknown, options?: ApiClientRequestOptions) {
    return request<T>({ ...options, method: "PATCH", path, body });
  },
  put<T>(path: string, body?: unknown, options?: ApiClientRequestOptions) {
    return request<T>({ ...options, method: "PUT", path, body });
  },
  delete<T>(path: string, options?: ApiClientRequestOptions) {
    return request<T>({ ...options, method: "DELETE", path });
  },
};

/** Test helper — resets single-flight refresh state. */
export function resetRefreshStateForTests() {
  refreshInFlight = null;
}
