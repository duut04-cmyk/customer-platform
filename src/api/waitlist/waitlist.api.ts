import { apiClient } from "../client";
import { ApiError } from "../errors";
import { WAITLIST_ENDPOINTS } from "./waitlist.constants";
import type {
  WaitlistConfirmationEmailStatus,
  WaitlistRegistrationRequest,
  WaitlistRegistrationResponse,
  WaitlistRegistrationStatus,
} from "./waitlist.types";

const ALLOWED_CONFIRMATION_EMAIL_BY_STATUS: Record<
  WaitlistRegistrationStatus,
  readonly WaitlistConfirmationEmailStatus[]
> = {
  REGISTERED: ["ACCEPTED", "FAILED", "RECONCILIATION_REQUIRED", "NOT_SENT"],
  ALREADY_REGISTERED: ["NOT_SENT"],
};

const TOP_LEVEL_RESPONSE_KEYS = new Set(["success", "data", "message"]);
const REGISTRATION_DATA_KEYS = new Set(["status", "confirmationEmail"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  record: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
): boolean {
  return Object.keys(record).every((key) => allowedKeys.has(key));
}

function invalidWaitlistRegistrationResponse(): ApiError {
  return new ApiError({
    status: 502,
    code: "INVALID_WAITLIST_RESPONSE",
    message: "Waitlist registration response was invalid.",
  });
}

/**
 * Validates the verified backend public-registration success contract:
 * `{ success: true, data: { status, confirmationEmail }, message }`
 * where `REGISTERED` allows `ACCEPTED`, `FAILED`, `RECONCILIATION_REQUIRED`,
 * or `NOT_SENT` (confirmation emails disabled by an administrator), and
 * `ALREADY_REGISTERED` requires `NOT_SENT`.
 *
 * Throws a safe ApiError (never exposing response contents) when the envelope
 * or fields are missing, malformed, unknown, or contradictory.
 */
export function parseWaitlistRegistrationResponse(
  value: unknown,
): WaitlistRegistrationResponse {
  if (
    !isRecord(value) ||
    value.success !== true ||
    !hasOnlyKeys(value, TOP_LEVEL_RESPONSE_KEYS)
  ) {
    throw invalidWaitlistRegistrationResponse();
  }

  const data = value.data;
  if (!isRecord(data) || !hasOnlyKeys(data, REGISTRATION_DATA_KEYS)) {
    throw invalidWaitlistRegistrationResponse();
  }

  const status = data.status;
  if (status !== "REGISTERED" && status !== "ALREADY_REGISTERED") {
    throw invalidWaitlistRegistrationResponse();
  }

  const confirmationEmail = data.confirmationEmail;
  if (
    confirmationEmail !== "ACCEPTED" &&
    confirmationEmail !== "FAILED" &&
    confirmationEmail !== "RECONCILIATION_REQUIRED" &&
    confirmationEmail !== "NOT_SENT"
  ) {
    throw invalidWaitlistRegistrationResponse();
  }

  if (!ALLOWED_CONFIRMATION_EMAIL_BY_STATUS[status].includes(confirmationEmail)) {
    throw invalidWaitlistRegistrationResponse();
  }

  const message = value.message;
  if (typeof message !== "string" || message.trim().length === 0) {
    throw invalidWaitlistRegistrationResponse();
  }

  return {
    success: true,
    data: { status, confirmationEmail },
    message,
  };
}

/**
 * Public waitlist registration. Uses `auth: false` so no access token is
 * attached and no refresh-token flow runs, and `credentials: "omit"` so the
 * public request never sends browser cookies.
 */
export async function registerWaitlist(
  body: WaitlistRegistrationRequest,
): Promise<WaitlistRegistrationResponse> {
  const raw = await apiClient.post<unknown>(WAITLIST_ENDPOINTS.register, body, {
    auth: false,
    credentials: "omit",
  });
  return parseWaitlistRegistrationResponse(raw);
}
