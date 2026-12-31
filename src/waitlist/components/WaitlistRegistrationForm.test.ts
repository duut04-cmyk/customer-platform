// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/errors";
import type { WaitlistRegistrationResponse } from "@/api/waitlist";
import WaitlistRegistrationForm from "./WaitlistRegistrationForm";

const mocks = vi.hoisted(() => ({
  registerWaitlist: vi.fn(),
}));

vi.mock("@/api/waitlist", () => ({
  registerWaitlist: mocks.registerWaitlist,
  WAITLIST_REGISTRATION_SOURCE: "WAITLIST_PAGE",
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function renderForm() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(createElement(WaitlistRegistrationForm));
  });
}

function inputByName(name: "name" | "email"): HTMLInputElement {
  const input = container!.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  if (!input) throw new Error(`Missing input ${name}`);
  return input;
}

function setInputValue(name: "name" | "email", value: string) {
  const input = inputByName(name);
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  if (!setter) throw new Error("Input value setter unavailable");
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function currentForm(): HTMLFormElement {
  const form = container!.querySelector<HTMLFormElement>("form");
  if (!form) throw new Error("Missing waitlist form");
  return form;
}

async function submitCurrentForm() {
  const form = currentForm();
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await Promise.resolve();
  });
}

function successResponse(
  confirmationEmail: "ACCEPTED" | "FAILED" | "RECONCILIATION_REQUIRED" = "ACCEPTED",
): WaitlistRegistrationResponse {
  return {
    success: true,
    data: { status: "REGISTERED", confirmationEmail },
    message: "You're on the waitlist.",
  };
}

beforeEach(() => {
  mocks.registerWaitlist.mockReset();
});

afterEach(() => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  container?.remove();
  container = null;
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("WaitlistRegistrationForm", () => {
  it("renders accessible labeled fields and shows field-level validation errors", async () => {
    renderForm();

    const nameInput = inputByName("name");
    const emailInput = inputByName("email");
    const labels = [...container!.querySelectorAll("label")];
    expect(labels).toHaveLength(2);
    expect(labels.map((label) => label.htmlFor).sort()).toEqual(
      [nameInput.id, emailInput.id].sort(),
    );
    expect(nameInput.required).toBe(true);
    expect(emailInput.required).toBe(true);
    expect(nameInput.getAttribute("autocomplete")).toBe("name");
    expect(emailInput.getAttribute("autocomplete")).toBe("email");

    await submitCurrentForm();
    expect(mocks.registerWaitlist).not.toHaveBeenCalled();
    expect(container!.textContent).toContain("Please enter your full name.");
    expect(container!.textContent).toContain("Please enter your email address.");
    expect(nameInput.getAttribute("aria-invalid")).toBe("true");
    const nameErrorId = nameInput.getAttribute("aria-describedby");
    expect(nameErrorId).toBeTruthy();
    expect(document.getElementById(nameErrorId!)?.textContent).toContain(
      "Please enter your full name.",
    );

    setInputValue("name", "J");
    setInputValue("email", "not-an-email");
    await submitCurrentForm();
    expect(container!.textContent).toContain("Name must be at least 2 characters.");
    expect(container!.textContent).toContain("Please enter a valid email address.");
    expect(mocks.registerWaitlist).not.toHaveBeenCalled();
  });

  it("submits normalized values once, shows loading state, prevents double submit, and announces success", async () => {
    const pending = deferred<WaitlistRegistrationResponse>();
    mocks.registerWaitlist.mockReturnValueOnce(pending.promise);
    renderForm();

    setInputValue("name", "  Jane Doe  ");
    setInputValue("email", "  Jane.Doe@Example.COM  ");
    await submitCurrentForm();

    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);
    expect(mocks.registerWaitlist).toHaveBeenCalledWith({
      name: "Jane Doe",
      email: "jane.doe@example.com",
      source: "WAITLIST_PAGE",
    });

    const submitButton = container!.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(submitButton?.disabled).toBe(true);
    expect(submitButton?.getAttribute("aria-busy")).toBe("true");
    expect(submitButton?.textContent).toContain("Joining waitlist...");
    expect(currentForm().getAttribute("aria-busy")).toBe("true");
    expect(inputByName("name").value).toBe("Jane Doe");
    expect(inputByName("email").value).toBe("jane.doe@example.com");

    await submitCurrentForm();
    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve(successResponse());
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container!.textContent).toContain("You're on the list!");
    expect(container!.textContent).toContain(
      "Your waitlist registration is confirmed.",
    );
    expect(container!.textContent).toContain("has been accepted for sending");
    expect(container!.textContent).not.toContain("queued");
    expect(container!.textContent).toContain("jane.doe@example.com");
    expect(container!.textContent).toContain("Doot launches January 13, 2027.");
    expect(container!.textContent).toContain(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(container!.textContent).toContain(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(container!.textContent).not.toContain("5% OFF platform fees");
    expect(container!.textContent).not.toContain("5% discount on the platform fees");
    expect(container!.textContent).toContain("Doot determines eligibility");
    expect(container!.textContent).not.toContain("has been delivered");
    expect(container!.querySelector("section")?.getAttribute("data-email-status")).toBe(
      "ACCEPTED",
    );
    expect(container!.querySelector("form")).toBeNull();
    const status = container!.querySelector('[role="status"]');
    expect(status).toBeTruthy();
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(container!.querySelector("section")?.className).toContain("home-card-enter");
  });

  it("shows a neutral already-registered confirmation without claiming another email was sent", async () => {
    mocks.registerWaitlist.mockResolvedValueOnce({
      success: true,
      data: { status: "ALREADY_REGISTERED", confirmationEmail: "NOT_SENT" },
      message: "This email is already registered.",
    });
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain("This email is already on the waitlist");
    expect(container!.textContent).toContain("No new confirmation email was sent.");
    expect(container!.textContent).not.toContain(
      "No new confirmation email was queued",
    );
    expect(container!.querySelector('[role="status"]')).toBeTruthy();
    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);
  });

  it("confirms registration independently and reports a failed confirmation email without asking to register again", async () => {
    mocks.registerWaitlist.mockResolvedValueOnce(successResponse("FAILED"));
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain("You're on the list!");
    expect(container!.textContent).toContain(
      "Your waitlist registration is confirmed.",
    );
    expect(container!.textContent).toContain(
      "We couldn't send the confirmation email right now",
    );
    expect(container!.textContent).toContain("Please do not register again.");
    expect(container!.textContent).not.toContain("has been accepted for sending");
    expect(container!.textContent).not.toContain("was sent");
    expect(container!.querySelector("section")?.getAttribute("data-email-status")).toBe(
      "FAILED",
    );
    expect(container!.querySelector("form")).toBeNull();
    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);
  });

  it("keeps registration success clear when the confirmation email outcome is unknown", async () => {
    mocks.registerWaitlist.mockResolvedValueOnce(
      successResponse("RECONCILIATION_REQUIRED"),
    );
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain("You're on the list!");
    expect(container!.textContent).toContain(
      "Your waitlist registration is confirmed.",
    );
    expect(container!.textContent).toContain(
      "We couldn't confirm whether the confirmation email",
    );
    expect(container!.textContent).toContain("was sent");
    expect(container!.textContent).toContain("you do not need to register again");
    expect(container!.textContent).not.toContain("has been accepted for sending");
    expect(container!.textContent).not.toContain("We couldn't send");
    expect(container!.querySelector("section")?.getAttribute("data-email-status")).toBe(
      "RECONCILIATION_REQUIRED",
    );
    expect(container!.querySelector("form")).toBeNull();
    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);
  });

  it("shows a registration-closed state on HTTP 410 without offering retry", async () => {
    mocks.registerWaitlist.mockRejectedValueOnce(
      new ApiError({
        status: 410,
        code: "WAITLIST_REGISTRATION_CLOSED",
        message: "Waitlist registration is closed.",
      }),
    );
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain("Waitlist registration is closed");
    expect(container!.textContent).toContain("January 12, 2027");
    expect(container!.textContent).toContain("January 13, 2027");
    expect(container!.textContent).not.toContain("23:59:59");
    expect(container!.textContent).not.toContain("00:00:00");
    expect(container!.textContent).not.toContain(".000");
    expect(container!.querySelector("form")).toBeNull();
    expect(container!.querySelector('button[type="submit"]')).toBeNull();
    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(1);
  });

  it("handles rate limiting with Retry-After countdown and re-enables submission", async () => {
    vi.useFakeTimers();
    mocks.registerWaitlist.mockRejectedValueOnce(
      new ApiError({
        status: 429,
        code: "RATE_LIMIT_EXCEEDED",
        message: "Too many requests. Please try again later.",
        retryAfterSeconds: 42,
      }),
    );
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain(
      "Too many requests. Please try again in 42 seconds.",
    );
    const button = container!.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(button?.disabled).toBe(true);
    expect(button?.textContent).toContain("Try again in 42s");
    expect(container!.querySelector('[role="status"]')).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(container!.textContent).toContain(
      "Too many requests. Please try again in 41 seconds.",
    );
    expect(button?.textContent).toContain("Try again in 41s");

    for (let second = 0; second < 41; second += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
    }
    const recoveredButton = container!.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(recoveredButton?.disabled).toBe(false);
    expect(recoveredButton?.textContent).toContain("Join the Waitlist");
    expect(container!.textContent).not.toContain("Too many requests");
  });

  it("uses the documented fallback countdown when Retry-After is missing, then re-enables submission", async () => {
    vi.useFakeTimers();
    mocks.registerWaitlist.mockRejectedValueOnce(
      new ApiError({
        status: 429,
        code: "RATE_LIMIT_EXCEEDED",
        message: "Too many requests.",
      }),
    );
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain(
      "Too many requests. Please try again in 60 seconds.",
    );
    const button = container!.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(button?.disabled).toBe(true);
    expect(button?.textContent).toContain("Try again in 60s");
    expect(container!.querySelector('[role="status"]')).toBeTruthy();

    for (let second = 0; second < 60; second += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
    }
    const recoveredButton = container!.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(recoveredButton?.disabled).toBe(false);
    expect(recoveredButton?.textContent).toContain("Join the Waitlist");
    expect(container!.textContent).not.toContain("Too many requests");
  });

  it("preserves values on network failure, offers retry, and succeeds on retry", async () => {
    mocks.registerWaitlist
      .mockRejectedValueOnce(
        new ApiError({
          status: 0,
          code: "NETWORK_ERROR",
          message: "Network request failed.",
        }),
      )
      .mockResolvedValueOnce(successResponse());
    renderForm();
    setInputValue("name", "  Jane Doe  ");
    setInputValue("email", "  Jane.Doe@Example.COM ");

    await submitCurrentForm();

    expect(container!.textContent).toContain(
      "We couldn't reach Doot. Check your connection and try again.",
    );
    expect(container!.textContent).not.toContain("Network request failed.");
    expect(inputByName("name").value).toBe("Jane Doe");
    expect(inputByName("email").value).toBe("jane.doe@example.com");
    const retryButton = container!.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(retryButton?.disabled).toBe(false);
    expect(retryButton?.textContent).toContain("Try again");
    expect(container!.querySelector('[role="alert"]')).toBeTruthy();

    await submitCurrentForm();

    expect(mocks.registerWaitlist).toHaveBeenCalledTimes(2);
    expect(mocks.registerWaitlist).toHaveBeenNthCalledWith(2, {
      name: "Jane Doe",
      email: "jane.doe@example.com",
      source: "WAITLIST_PAGE",
    });
    expect(container!.textContent).toContain("You're on the list!");
  });

  it("shows the no-payment reassurance and accessible submit CTA on the initial form", () => {
    renderForm();

    expect(container!.textContent).toContain("Reserve your place.");
    expect(container!.textContent).toContain("No payment required to register.");
    const submit = container!.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submit?.textContent?.replace(/\s+/g, " ").trim()).toBe("Join the Waitlist");
    expect(submit?.disabled).toBe(false);
    expect(container!.querySelectorAll("label")).toHaveLength(2);
  });

  it("shows a safe error state instead of false success for a malformed successful response", async () => {
    mocks.registerWaitlist.mockResolvedValueOnce({
      success: true,
      data: { status: "REGISTERED", confirmationEmail: "SENT" },
      message: "Tampered backend payload",
    } as unknown as WaitlistRegistrationResponse);
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain(
      "The waitlist is temporarily unavailable. Please try again shortly.",
    );
    expect(container!.textContent).not.toContain("You're on the list!");
    expect(container!.textContent).not.toContain("Tampered backend payload");
    expect(container!.textContent).not.toContain("accepted for sending");
    expect(container!.querySelector("form")).toBeTruthy();
    expect(container!.querySelector('[role="alert"]')).toBeTruthy();
    expect(inputByName("name").value).toBe("Jane Doe");
    expect(inputByName("email").value).toBe("jane@example.com");
    expect(
      container!.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled,
    ).toBe(false);
  });

  it("shows safe messaging on unexpected server failures and preserves values", async () => {
    mocks.registerWaitlist.mockRejectedValueOnce(
      new ApiError({
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Sensitive backend stack detail",
      }),
    );
    renderForm();
    setInputValue("name", "Jane Doe");
    setInputValue("email", "jane@example.com");

    await submitCurrentForm();

    expect(container!.textContent).toContain(
      "The waitlist is temporarily unavailable. Please try again shortly.",
    );
    expect(container!.textContent).not.toContain("Sensitive backend stack");
    expect(inputByName("name").value).toBe("Jane Doe");
    expect(inputByName("email").value).toBe("jane@example.com");
    expect(
      container!.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled,
    ).toBe(false);
  });
});
