import { describe, expect, it } from "vitest";
import { shouldAutoConfirmBooking } from "./booking-confirm-policy";

describe("shouldAutoConfirmBooking", () => {
  it("allows auto-confirm only for a fresh in-page booking flow", () => {
    expect(shouldAutoConfirmBooking({ restoredFromUrl: false })).toBe(true);
  });

  it("requires an explicit action for restored or resumed booking URLs", () => {
    expect(shouldAutoConfirmBooking({ restoredFromUrl: true })).toBe(false);
  });
});
