/**
 * Approved Waitlist policy display and machine-readable fallback values.
 *
 * The Backend canonical policy remains authoritative and is exposed at
 * GET /api/v1/waitlist/policy. Keep these static SSR/metadata/initial-render
 * fallback values synchronized with backend `waitlist.constants.ts` /
 * `waitlist.copy.ts`; cross-application consistency tests enforce parity. The
 * regular platform fee is runtime-configurable with a default of 10%, not
 * permanently fixed.
 */
export const WAITLIST_POLICY = {
  timeZone: "Asia/Kolkata",
  launchDate: "January 13, 2027",
  launchDateTimeIst: "January 13, 2027, 00:00:00 IST",
  launchAtIso: "2027-01-12T18:30:00.000Z",
  promotionPeriodIst: "January 13, 2027 through April 12, 2027 inclusive IST",
  promotionStartsAtIso: "2027-01-12T18:30:00.000Z",
  promotionEndsAtIso: "2027-04-12T18:30:00.000Z",
  cutoffDateTimeIst: "January 12, 2027, 23:59:59 IST",
  registrationCutoffAtIso: "2027-01-12T18:29:59.000Z",
  promotionFeePercent: 5,
  regularPlatformFeeDefaultPercent: 10,
  gstPercent: 18,
} as const;

/**
 * Display-only copy for the public waitlist page. Backend policy and persisted
 * eligibility remain authoritative for pricing and waitlist participation.
 */
export const WAITLIST_DISPLAY_COPY = {
  launchDate: WAITLIST_POLICY.launchDate,
  launchDateTimeIst: WAITLIST_POLICY.launchDateTimeIst,
  promotionPeriodIst: WAITLIST_POLICY.promotionPeriodIst,
  cutoffDateTimeIst: WAITLIST_POLICY.cutoffDateTimeIst,
  promotionFeePercent: WAITLIST_POLICY.promotionFeePercent,
  regularFeeDescription: `runtime-configured platform fee (default ${WAITLIST_POLICY.regularPlatformFeeDefaultPercent}%)`,
  gstDescription: `${WAITLIST_POLICY.gstPercent}% GST on the provider quote plus platform fee`,
} as const;
