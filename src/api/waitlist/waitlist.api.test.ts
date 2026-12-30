import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../client";
import { WAITLIST_ENDPOINTS } from "./waitlist.constants";
import { parseWaitlistRegistrationResponse, registerWaitlist } from "./waitlist.api";

vi.mock("../client", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  setAccessTokenGetter: vi.fn(),
  setSessionRefreshCallbacks: vi.fn(),
}));

const requestBody = {
  name: "Jane Doe",
  email: "jane@example.com",
  source: "WAITLIST_PAGE" as const,
};

const validNewResponse = {
  success: true,
  data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
  message:
    "You're on the waitlist. Your confirmation email has been accepted for sending.",
};

const validDuplicateResponse = {
  success: true,
  data: { status: "ALREADY_REGISTERED", confirmationEmail: "NOT_SENT" },
  message:
    "This email is already registered for the waitlist. No new confirmation email was sent.",
};

describe("waitlist.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("posts the registration payload without auth or cookies and accepts a valid new response", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(validNewResponse);

    const response = await registerWaitlist(requestBody);

    expect(apiClient.post).toHaveBeenCalledWith(
      WAITLIST_ENDPOINTS.register,
      requestBody,
      { auth: false, credentials: "omit" },
    );
    expect(response).toEqual(validNewResponse);
  });

  it("accepts a valid duplicate registration response", async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(validDuplicateResponse);

    const response = await registerWaitlist(requestBody);

    expect(response).toEqual(validDuplicateResponse);
  });

  it.each(["FAILED", "RECONCILIATION_REQUIRED"] as const)(
    "accepts a valid REGISTERED response with confirmationEmail %s",
    async (confirmationEmail) => {
      const payload = {
        success: true,
        data: { status: "REGISTERED", confirmationEmail },
        message: "Registration saved with a separate email outcome.",
      };
      vi.mocked(apiClient.post).mockResolvedValueOnce(payload);

      await expect(registerWaitlist(requestBody)).resolves.toEqual(payload);
    },
  );

  it.each([
    [
      "missing success indicator",
      {
        data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
        message: "Missing success.",
      },
    ],
    [
      "non-true success indicator",
      {
        success: false,
        data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
        message: "False success.",
      },
    ],
    [
      "missing registration status",
      {
        success: true,
        data: { confirmationEmail: "ACCEPTED" },
        message: "Missing status.",
      },
    ],
    [
      "unknown registration status",
      {
        success: true,
        data: { status: "PENDING", confirmationEmail: "ACCEPTED" },
        message: "Unknown status.",
      },
    ],
    [
      "missing confirmation-email state",
      {
        success: true,
        data: { status: "REGISTERED" },
        message: "Missing confirmation email state.",
      },
    ],
    [
      "legacy queued state is no longer accepted",
      {
        success: true,
        data: { status: "REGISTERED", confirmationEmail: "QUEUED" },
        message: "Legacy state.",
      },
    ],
    [
      "legacy not-queued state is no longer accepted",
      {
        success: true,
        data: { status: "ALREADY_REGISTERED", confirmationEmail: "NOT_QUEUED" },
        message: "Legacy state.",
      },
    ],
    [
      "invalid confirmation-email state",
      {
        success: true,
        data: { status: "REGISTERED", confirmationEmail: "SENT" },
        message: "Invalid confirmation email state.",
      },
    ],
    [
      "contradictory ALREADY_REGISTERED/ACCEPTED fields",
      {
        success: true,
        data: { status: "ALREADY_REGISTERED", confirmationEmail: "ACCEPTED" },
        message: "Contradictory fields.",
      },
    ],
    [
      "missing message",
      {
        success: true,
        data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
      },
    ],
    [
      "blank message",
      {
        success: true,
        data: { status: "REGISTERED", confirmationEmail: "ACCEPTED" },
        message: "   ",
      },
    ],
    [
      "unknown top-level field",
      {
        ...validNewResponse,
        unexpected: "field",
      },
    ],
    [
      "unknown registration data field",
      {
        success: true,
        data: {
          status: "REGISTERED",
          confirmationEmail: "ACCEPTED",
          unexpected: "field",
        },
        message: "Unexpected data field.",
      },
    ],
    ["null response", null],
    ["array response", []],
  ])("rejects a malformed successful response: %s", async (_label, payload) => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(payload);

    await expect(registerWaitlist(requestBody)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_WAITLIST_RESPONSE",
      message: "Waitlist registration response was invalid.",
    });
  });
});

describe("waitlist registration response with disabled emails", () => {
  it("accepts REGISTERED/NOT_SENT when confirmation emails are paused by admin", () => {
    expect(
      parseWaitlistRegistrationResponse({
        success: true,
        data: { status: "REGISTERED", confirmationEmail: "NOT_SENT" },
        message: "Registration saved; confirmation emails are paused.",
      }),
    ).toEqual({
      success: true,
      data: { status: "REGISTERED", confirmationEmail: "NOT_SENT" },
      message: "Registration saved; confirmation emails are paused.",
    });
  });
});
