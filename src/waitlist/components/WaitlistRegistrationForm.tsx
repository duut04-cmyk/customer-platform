"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { isApiError } from "@/api/errors";
import { registerWaitlist, WAITLIST_REGISTRATION_SOURCE } from "@/api/waitlist";
import { parseWaitlistRegistrationResponse } from "@/api/waitlist/waitlist.api";
import type { WaitlistConfirmationEmailStatus } from "@/api/waitlist/waitlist.types";
import Button from "@/common/components/Button";
import Input from "@/common/components/Input";
import { ArrowRightIcon } from "@/home/components/icons";
import {
  WAITLIST_EMAIL_MAX_LENGTH,
  WAITLIST_NAME_MAX_LENGTH,
  normalizeWaitlistSubmission,
  validateWaitlistForm,
  type WaitlistFormErrors,
} from "../waitlistForm";
import { WAITLIST_DISPLAY_COPY } from "../waitlistCopy";
import { resolveWaitlistRateLimitDelaySeconds } from "../waitlistRetry";

type DeliveredRegistrationEmailStatus = WaitlistConfirmationEmailStatus;

type SubmissionOutcome =
  | {
      kind: "registered";
      email: string;
      emailStatus: DeliveredRegistrationEmailStatus;
    }
  | { kind: "duplicate" }
  | { kind: "closed" };

function WaitlistSpinner() {
  return (
    <svg
      className="h-4 w-4 motion-safe:animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

function SuccessCheckIcon() {
  return (
    <span
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-[0_14px_30px_-14px_rgba(5,150,105,0.65)] ring-8 ring-emerald-50"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none">
        <path
          d="m5 12.5 4.2 4.2L19 7"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function InfoIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[18px] bg-[#FFF0E3] text-accent ring-8 ring-[#FFF8F1] ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M12 10.5V17M12 7.25h.01"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function ClosedIcon() {
  return (
    <span
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-surface text-muted-foreground ring-8 ring-surface/50"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none">
        <rect
          x="5"
          y="10"
          width="14"
          height="10"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M8 10V7.5a4 4 0 018 0V10"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

const cardClassName =
  "home-card-enter relative overflow-hidden rounded-[22px] border border-border/80 bg-white p-5 shadow-[0_24px_60px_-38px_rgba(23,23,23,0.4)] sm:p-7 md:p-8";
const cardAccentClassName =
  "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-accent/70 to-transparent";

export default function WaitlistRegistrationForm() {
  const headingId = useId();
  const nameId = useId();
  const emailId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<WaitlistFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (rateLimitSeconds <= 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setRateLimitSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [rateLimitSeconds]);

  const rateLimited = rateLimitSeconds > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlightRef.current || submitting || rateLimited) {
      return;
    }

    const normalized = normalizeWaitlistSubmission({ name, email });
    setName(normalized.name);
    setEmail(normalized.email);

    const nextErrors = validateWaitlistForm(normalized);
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.email) {
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setFormError(null);

    try {
      const response = parseWaitlistRegistrationResponse(
        await registerWaitlist({
          name: normalized.name,
          email: normalized.email,
          source: WAITLIST_REGISTRATION_SOURCE,
        }),
      );

      if (response.data.status === "ALREADY_REGISTERED") {
        setOutcome({ kind: "duplicate" });
      } else {
        setOutcome({
          kind: "registered",
          email: normalized.email,
          emailStatus: response.data
            .confirmationEmail as DeliveredRegistrationEmailStatus,
        });
      }
    } catch (cause) {
      if (isApiError(cause)) {
        if (cause.status === 410 || cause.code === "WAITLIST_REGISTRATION_CLOSED") {
          setFormError(null);
          setRateLimitSeconds(0);
          setOutcome({ kind: "closed" });
        } else if (cause.status === 429 || cause.code === "RATE_LIMIT_EXCEEDED") {
          setFormError(null);
          setRateLimitSeconds(
            resolveWaitlistRateLimitDelaySeconds(cause.retryAfterSeconds),
          );
        } else if (cause.status === 0) {
          setFormError("We couldn't reach Doot. Check your connection and try again.");
        } else if (cause.status >= 500) {
          setFormError(
            "The waitlist is temporarily unavailable. Please try again shortly.",
          );
        } else if (cause.status === 400) {
          setFormError("Please check your details and try again.");
        } else {
          setFormError("Something went wrong. Please try again.");
        }
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const handleResetOutcome = () => {
    if (outcome?.kind === "registered") {
      setName("");
    }
    setEmail("");
    setErrors({});
    setFormError(null);
    setRateLimitSeconds(0);
    setOutcome(null);
  };

  if (outcome) {
    return (
      <section
        aria-labelledby={headingId}
        className={cardClassName}
        data-outcome={outcome.kind}
        data-email-status={
          outcome.kind === "registered" ? outcome.emailStatus : undefined
        }
      >
        <div className={cardAccentClassName} aria-hidden="true" />
        <div className="relative z-10">
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="space-y-5"
          >
            {outcome.kind === "registered" && (
              <>
                <div className="flex items-start gap-4">
                  <SuccessCheckIcon />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-emerald-700">
                      Registration confirmed
                    </p>
                    <h2
                      id={headingId}
                      className="mt-1 text-heading font-bold tracking-[-0.03em] text-foreground sm:text-[2.1rem] sm:leading-[1.15]"
                    >
                      You&apos;re on the list!
                    </h2>
                  </div>
                </div>
                {outcome.emailStatus === "ACCEPTED" && (
                  <p className="text-body leading-relaxed text-muted-foreground">
                    Your waitlist registration is confirmed. Your confirmation email to{" "}
                    <span className="break-all font-semibold text-foreground">
                      {outcome.email}
                    </span>{" "}
                    has been accepted for sending. It may take a few minutes to arrive;
                    you do not need to register again.
                  </p>
                )}
                {outcome.emailStatus === "FAILED" && (
                  <p className="text-body leading-relaxed text-muted-foreground">
                    Your waitlist registration is confirmed. We couldn&apos;t send the
                    confirmation email right now, but your place is saved. Please do not
                    register again.
                  </p>
                )}
                {outcome.emailStatus === "RECONCILIATION_REQUIRED" && (
                  <p className="text-body leading-relaxed text-muted-foreground">
                    Your waitlist registration is confirmed. We couldn&apos;t confirm
                    whether the confirmation email to{" "}
                    <span className="break-all font-semibold text-foreground">
                      {outcome.email}
                    </span>{" "}
                    was sent. Your place is saved, and you do not need to register
                    again.
                  </p>
                )}
                {outcome.emailStatus === "NOT_SENT" && (
                  <p className="text-body leading-relaxed text-muted-foreground">
                    Your waitlist registration is confirmed. Confirmation emails are
                    currently paused, so no confirmation email was sent. Your place is
                    saved, and you do not need to register again.
                  </p>
                )}
                <div className="rounded-[16px] border border-accent/20 bg-[#FFF8F1] px-4 py-3.5 text-small leading-relaxed text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    Doot launches {WAITLIST_DISPLAY_COPY.launchDate}.
                  </p>
                  <p className="mt-1.5">
                    Watch for further launch updates. Eligible waitlist members receive
                    a {WAITLIST_DISPLAY_COPY.promotionFeePercent}% platform fee during
                    the promotion period, {WAITLIST_DISPLAY_COPY.promotionPeriodIst}.
                    Joining the waitlist does not guarantee promotional eligibility;
                    Doot determines eligibility. Otherwise the{" "}
                    {WAITLIST_DISPLAY_COPY.regularFeeDescription} applies. Taxes:{" "}
                    {WAITLIST_DISPLAY_COPY.gstDescription}.
                  </p>
                </div>
              </>
            )}

            {outcome.kind === "duplicate" && (
              <>
                <div className="flex items-start gap-4">
                  <InfoIcon />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-accent">
                      Already registered
                    </p>
                    <h2
                      id={headingId}
                      className="mt-1 text-heading font-bold tracking-[-0.03em] text-foreground sm:text-[2.1rem] sm:leading-[1.15]"
                    >
                      This email is already on the waitlist
                    </h2>
                  </div>
                </div>
                <p className="text-body leading-relaxed text-muted-foreground">
                  No new confirmation email was sent. If you previously registered,
                  you&apos;re all set—watch for further launch updates.
                </p>
              </>
            )}

            {outcome.kind === "closed" && (
              <>
                <div className="flex items-start gap-4">
                  <ClosedIcon />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                      Registration closed
                    </p>
                    <h2
                      id={headingId}
                      className="mt-1 text-heading font-bold tracking-[-0.03em] text-foreground sm:text-[2.1rem] sm:leading-[1.15]"
                    >
                      Waitlist registration is closed
                    </h2>
                  </div>
                </div>
                <p className="text-body leading-relaxed text-muted-foreground">
                  Registration closed after the eligibility cutoff of{" "}
                  {WAITLIST_DISPLAY_COPY.cutoffDateTimeIst}. Watch for Doot launch
                  updates ahead of {WAITLIST_DISPLAY_COPY.launchDate} (
                  {WAITLIST_DISPLAY_COPY.launchDateTimeIst}).
                </p>
              </>
            )}
          </div>

          {(outcome.kind === "registered" || outcome.kind === "duplicate") && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleResetOutcome}
              className="mt-6 h-12 w-full rounded-[12px] text-body font-semibold"
            >
              {outcome.kind === "registered"
                ? "Register another email"
                : "Use a different email"}
            </Button>
          )}
        </div>
      </section>
    );
  }

  const displayedError = rateLimited
    ? `Too many requests. Please try again in ${rateLimitSeconds} ${
        rateLimitSeconds === 1 ? "second" : "seconds"
      }.`
    : formError;

  const buttonLabel = submitting
    ? "Joining waitlist..."
    : rateLimited
      ? `Try again in ${rateLimitSeconds}s`
      : formError
        ? "Try again"
        : "Join the Waitlist";

  return (
    <section aria-labelledby={headingId} className={cardClassName}>
      <div className={cardAccentClassName} aria-hidden="true" />
      <div className="relative z-10">
        <div className="space-y-2">
          <p className="text-[0.625rem] font-bold uppercase tracking-[0.18em] text-accent">
            Registration
          </p>
          <h2
            id={headingId}
            className="text-heading font-bold tracking-[-0.03em] text-foreground sm:text-[2.1rem] sm:leading-[1.15]"
          >
            Reserve your place.
          </h2>
          <p className="text-small leading-relaxed text-muted-foreground sm:text-body">
            Join the Doot launch waitlist. Enter your full name and email address.
          </p>
        </div>

        <form
          className="mt-5 space-y-4 sm:mt-6 sm:space-y-5"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={submitting}
        >
          <div>
            <label
              htmlFor={nameId}
              className="mb-1.5 block text-small font-semibold text-foreground"
            >
              Full name
            </label>
            <Input
              id={nameId}
              name="name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) {
                  setErrors((current) => ({ ...current, name: undefined }));
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="Jane Doe"
              autoComplete="name"
              required
              aria-required="true"
              error={Boolean(errors.name)}
              aria-describedby={errors.name ? nameErrorId : undefined}
              disabled={submitting}
              maxLength={WAITLIST_NAME_MAX_LENGTH}
              className="h-12 rounded-[10px] px-3.5 text-body"
            />
            {errors.name && (
              <p
                id={nameErrorId}
                role="alert"
                className="mt-1.5 text-caption font-medium text-red-600"
              >
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={emailId}
              className="mb-1.5 block text-small font-semibold text-foreground"
            >
              Email address
            </label>
            <Input
              id={emailId}
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) {
                  setErrors((current) => ({ ...current, email: undefined }));
                }
                if (formError) {
                  setFormError(null);
                }
              }}
              placeholder="you@example.com"
              autoComplete="email"
              inputMode="email"
              required
              aria-required="true"
              error={Boolean(errors.email)}
              aria-describedby={errors.email ? emailErrorId : undefined}
              disabled={submitting}
              maxLength={WAITLIST_EMAIL_MAX_LENGTH}
              className="h-12 rounded-[10px] px-3.5 text-body"
            />
            {errors.email && (
              <p
                id={emailErrorId}
                role="alert"
                className="mt-1.5 text-caption font-medium text-red-600"
              >
                {errors.email}
              </p>
            )}
          </div>

          {displayedError && (
            <div
              role={rateLimited ? "status" : "alert"}
              aria-live={rateLimited ? "polite" : "assertive"}
              className="rounded-[12px] border border-accent/25 bg-[#FFF8F1] px-4 py-3 text-small leading-relaxed text-foreground"
            >
              {displayedError}
            </div>
          )}

          <div className="pt-0.5">
            <Button
              type="submit"
              className="home-cta h-12 w-full gap-2 rounded-[12px] text-body font-bold shadow-[0_10px_26px_-8px_rgba(255,107,10,0.55)]"
              disabled={submitting || rateLimited}
              aria-busy={submitting}
            >
              {submitting && <WaitlistSpinner />}
              {buttonLabel}
              {!submitting && !rateLimited && !formError && <ArrowRightIcon />}
            </Button>
          </div>

          <p className="text-center text-caption leading-relaxed text-muted-foreground">
            No payment required to register. We only use your name and email to manage
            your waitlist registration.
          </p>
        </form>
      </div>
    </section>
  );
}
