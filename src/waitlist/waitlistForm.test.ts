import { describe, expect, it } from "vitest";
import {
  normalizeWaitlistSubmission,
  validateWaitlistForm,
  WAITLIST_EMAIL_MAX_LENGTH,
  WAITLIST_NAME_MAX_LENGTH,
} from "./waitlistForm";

describe("waitlist form helpers", () => {
  it("trims the full name and trims/lowercases the email", () => {
    expect(
      normalizeWaitlistSubmission({
        name: "  Jane Doe  ",
        email: "  Jane.Doe@Example.COM  ",
      }),
    ).toEqual({
      name: "Jane Doe",
      email: "jane.doe@example.com",
    });
  });

  it("preserves plus suffixes and dots while normalizing case and whitespace", () => {
    expect(
      normalizeWaitlistSubmission({
        name: "  Jane Doe ",
        email: " \tJane.Doe+Waitlist@Example.COM\n",
      }),
    ).toEqual({
      name: "Jane Doe",
      email: "jane.doe+waitlist@example.com",
    });
    expect(
      normalizeWaitlistSubmission({
        name: "Jane Doe",
        email: "janedoe@example.com",
      }).email,
    ).not.toBe(
      normalizeWaitlistSubmission({
        name: "Jane Doe",
        email: "jane.doe@example.com",
      }).email,
    );
    expect(
      normalizeWaitlistSubmission({
        name: "Jane Doe",
        email: "jane+tag@example.com",
      }).email,
    ).not.toBe(
      normalizeWaitlistSubmission({
        name: "Jane Doe",
        email: "jane@example.com",
      }).email,
    );
    expect(
      validateWaitlistForm({
        name: "Jane Doe",
        email: "Jane.Doe+Waitlist@Example.COM",
      }),
    ).toEqual({});
  });

  it("requires both name and email", () => {
    expect(validateWaitlistForm({ name: "   ", email: "   " })).toEqual({
      name: "Please enter your full name.",
      email: "Please enter your email address.",
    });
  });

  it("validates name length and email format", () => {
    expect(validateWaitlistForm({ name: "J", email: "not-an-email" })).toEqual({
      name: "Name must be at least 2 characters.",
      email: "Please enter a valid email address.",
    });

    expect(
      validateWaitlistForm({
        name: "a".repeat(WAITLIST_NAME_MAX_LENGTH + 1),
        email: `${"a".repeat(WAITLIST_EMAIL_MAX_LENGTH)}@example.com`,
      }),
    ).toEqual({
      name: `Name must be ${WAITLIST_NAME_MAX_LENGTH} characters or fewer.`,
      email: `Email must be ${WAITLIST_EMAIL_MAX_LENGTH} characters or fewer.`,
    });
  });

  it("accepts valid trimmed values", () => {
    expect(
      validateWaitlistForm({
        name: "  Jane Doe ",
        email: "  jane@example.com ",
      }),
    ).toEqual({});
  });
});
