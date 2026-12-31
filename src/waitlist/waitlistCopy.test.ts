import { describe, expect, it } from "vitest";
import { WAITLIST_DISPLAY_COPY, WAITLIST_POLICY } from "./waitlistCopy";

describe("waitlist display copy", () => {
  it("keeps approved policy constants aligned with backend policy", () => {
    expect(WAITLIST_POLICY).toEqual({
      timeZone: "Asia/Kolkata",
      launchDate: "January 13, 2027",
      launchDateTimeIst: "January 13, 2027",
      launchAtIso: "2027-01-12T18:30:00.000Z",
      promotionPeriodIst: "January 13, 2027 through April 12, 2027 inclusive IST",
      promotionStartsAtIso: "2027-01-12T18:30:00.000Z",
      promotionEndsAtIso: "2027-04-12T18:30:00.000Z",
      cutoffDateTimeIst: "January 12, 2027",
      registrationCutoffAtIso: "2027-01-12T18:29:59.000Z",
      promotionFeePercent: 5,
      regularPlatformFeeDefaultPercent: 10,
      gstPercent: 18,
    });
  });

  it("derives launch, promotion, cutoff, regular fee, and GST messaging from the policy constants", () => {
    expect(WAITLIST_DISPLAY_COPY.launchDate).toBe(WAITLIST_POLICY.launchDate);
    expect(WAITLIST_DISPLAY_COPY.launchDateTimeIst).toBe(
      WAITLIST_POLICY.launchDateTimeIst,
    );
    expect(WAITLIST_DISPLAY_COPY.promotionPeriodIst).toBe(
      WAITLIST_POLICY.promotionPeriodIst,
    );
    expect(WAITLIST_DISPLAY_COPY.cutoffDateTimeIst).toBe(
      WAITLIST_POLICY.cutoffDateTimeIst,
    );
    expect(WAITLIST_DISPLAY_COPY.promotionFeePercent).toBe(
      WAITLIST_POLICY.promotionFeePercent,
    );
    expect(WAITLIST_DISPLAY_COPY.promotionOfferHeadline).toBe(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months!",
    );
    expect(WAITLIST_DISPLAY_COPY.promotionOfferDetail).toBe(
      "This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(WAITLIST_DISPLAY_COPY.promotionOfferExplanation).toBe(
      "Save 50% on platform fees — pay 5% instead of 10% for your first three months! This exclusive introductory offer gives you a 5% platform fee during the promotional period.",
    );
    expect(WAITLIST_DISPLAY_COPY.regularFeeDescription).toBe(
      "runtime-configured platform fee (default 10%)",
    );
    expect(WAITLIST_DISPLAY_COPY.regularFeeDescription).toContain(
      `${WAITLIST_POLICY.regularPlatformFeeDefaultPercent}%`,
    );
    expect(WAITLIST_DISPLAY_COPY.gstDescription).toBe(
      "18% GST on the provider quote plus platform fee",
    );
  });
});
