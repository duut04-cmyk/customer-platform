export const WAITLIST_NAME_MAX_LENGTH = 100;
export const WAITLIST_EMAIL_MAX_LENGTH = 320;

export type WaitlistFormValues = {
  name: string;
  email: string;
};

export type WaitlistFormErrors = {
  name?: string;
  email?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trims name and email; email is normalized to lowercase for submission. */
export function normalizeWaitlistSubmission(
  input: WaitlistFormValues,
): WaitlistFormValues {
  return {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
  };
}

/** Client-side usability validation; backend remains authoritative. */
export function validateWaitlistForm(input: WaitlistFormValues): WaitlistFormErrors {
  const name = input.name.trim();
  const email = input.email.trim();
  const errors: WaitlistFormErrors = {};

  if (!name) {
    errors.name = "Please enter your full name.";
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > WAITLIST_NAME_MAX_LENGTH) {
    errors.name = `Name must be ${WAITLIST_NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (email.length > WAITLIST_EMAIL_MAX_LENGTH) {
    errors.email = `Email must be ${WAITLIST_EMAIL_MAX_LENGTH} characters or fewer.`;
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  return errors;
}
