import {
  refreshAccessTokenSingleFlight,
  type RefreshAccessTokenOutcome,
} from "@/api/client";
import { ApiError, normalizeApiError } from "@/api/errors";
import { getAccessToken } from "@/auth/session";

function sessionRefreshUnavailableError(): ApiError {
  return new ApiError({
    status: 503,
    message: "We couldn't refresh your session right now. Please try again.",
    code: "SESSION_REFRESH_UNAVAILABLE",
  });
}

function unauthorizedError(): ApiError {
  return new ApiError({
    status: 401,
    message: "Sign in to continue.",
    code: "UNAUTHORIZED",
  });
}

async function ensureAccessToken(): Promise<string> {
  const existing = getAccessToken();
  if (existing) {
    return existing;
  }
  const outcome = await refreshAccessTokenSingleFlight();
  if (outcome === "unavailable") {
    throw sessionRefreshUnavailableError();
  }
  if (outcome !== "refreshed") {
    throw unauthorizedError();
  }
  const token = getAccessToken();
  if (!token) {
    throw unauthorizedError();
  }
  return token;
}

function handleRefreshOutcome(outcome: RefreshAccessTokenOutcome): void {
  if (outcome === "unavailable") {
    throw sessionRefreshUnavailableError();
  }
  // "invalid" clears the session in the client and falls through to the
  // original 401 response below; "refreshed" is handled by the caller.
}

async function parseJsonBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError({
      status: response.status,
      message: "Server returned invalid JSON.",
    });
  }
}

/** Authenticated POST to this Next.js app (e.g. /api/*) with refresh on 401. */
export async function sameOriginJsonPost<T>(
  path: string,
  body: unknown,
  options: { _retry?: boolean } = {},
): Promise<T> {
  const token = await ensureAccessToken();

  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: "Network request failed.",
      code: "NETWORK_ERROR",
    });
  }

  const parsedBody = await parseJsonBody(response);

  if (response.status === 401 && !options._retry) {
    const outcome = await refreshAccessTokenSingleFlight();
    if (outcome === "refreshed") {
      return sameOriginJsonPost<T>(path, body, { _retry: true });
    }
    handleRefreshOutcome(outcome);
  }

  if (!response.ok) {
    throw normalizeApiError(
      response.status,
      parsedBody,
      `Request failed with status ${response.status}.`,
    );
  }

  return parsedBody as T;
}

/** Authenticated multipart POST to this Next.js app with refresh on 401. */
export async function sameOriginFormPost<T>(
  path: string,
  formData: FormData,
  options: { _retry?: boolean } = {},
): Promise<T> {
  const token = await ensureAccessToken();

  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  } catch {
    throw new ApiError({
      status: 0,
      message: "Network request failed. Check your connection and try again.",
      code: "NETWORK_ERROR",
    });
  }

  const parsedBody = await parseJsonBody(response);

  if (response.status === 401 && !options._retry) {
    const outcome = await refreshAccessTokenSingleFlight();
    if (outcome === "refreshed") {
      return sameOriginFormPost<T>(path, formData, { _retry: true });
    }
    handleRefreshOutcome(outcome);
  }

  if (!response.ok) {
    throw normalizeApiError(
      response.status,
      parsedBody,
      `Request failed with status ${response.status}.`,
    );
  }

  return parsedBody as T;
}
