import { apiClient } from "../client";
import { WAITLIST_ENDPOINTS } from "./waitlist.constants";
import { WAITLIST_POLICY } from "@/waitlist/waitlistCopy";

export type WaitlistPolicyDisplay = {
  launchDate: string;
  launchDateTimeIst: string;
  cutoffDateTimeIst: string;
  promotionPeriodIst: string;
};

export type WaitlistPolicySnapshot = {
  timeZone: string;
  launchAt: string;
  registrationCutoffAt: string;
  promotionStartsAt: string;
  promotionEndsAt: string;
  promotionFeePercent: number;
  regularPlatformFeeDefaultPercent: number;
  gstPercent: number;
  display: WaitlistPolicyDisplay;
};

export type WaitlistPolicyLoadResult = {
  policy: WaitlistPolicySnapshot;
  source: "backend" | "fallback";
};

const RESPONSE_KEYS = new Set(["success", "data"]);
const POLICY_KEYS = new Set([
  "timeZone",
  "launchAt",
  "registrationCutoffAt",
  "promotionStartsAt",
  "promotionEndsAt",
  "promotionFeePercent",
  "regularPlatformFeeDefaultPercent",
  "gstPercent",
  "display",
]);
const DISPLAY_KEYS = new Set([
  "launchDate",
  "launchDateTimeIst",
  "cutoffDateTimeIst",
  "promotionPeriodIst",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: Record<string, unknown>, keys: ReadonlySet<string>) {
  return Object.keys(record).every((key) => keys.has(key));
}

function expectString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid waitlist policy field: ${key}`);
  }
  return value;
}

function expectIsoTimestamp(record: Record<string, unknown>, key: string): string {
  const value = expectString(record, key);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) {
    throw new Error(`Invalid waitlist policy timestamp: ${key}`);
  }
  if (Number.isNaN(Date.parse(value))) {
    throw new Error(`Invalid waitlist policy timestamp: ${key}`);
  }
  return value;
}

function expectFiniteNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid waitlist policy number: ${key}`);
  }
  return value;
}

export function parseWaitlistPolicyResponse(value: unknown): WaitlistPolicySnapshot {
  if (
    !isRecord(value) ||
    value.success !== true ||
    !hasOnlyKeys(value, RESPONSE_KEYS)
  ) {
    throw new Error("Invalid waitlist policy response.");
  }
  const data = value.data;
  if (!isRecord(data) || !hasOnlyKeys(data, POLICY_KEYS)) {
    throw new Error("Invalid waitlist policy data.");
  }
  const display = data.display;
  if (!isRecord(display) || !hasOnlyKeys(display, DISPLAY_KEYS)) {
    throw new Error("Invalid waitlist policy display.");
  }
  return {
    timeZone: expectString(data, "timeZone"),
    launchAt: expectIsoTimestamp(data, "launchAt"),
    registrationCutoffAt: expectIsoTimestamp(data, "registrationCutoffAt"),
    promotionStartsAt: expectIsoTimestamp(data, "promotionStartsAt"),
    promotionEndsAt: expectIsoTimestamp(data, "promotionEndsAt"),
    promotionFeePercent: expectFiniteNumber(data, "promotionFeePercent"),
    regularPlatformFeeDefaultPercent: expectFiniteNumber(
      data,
      "regularPlatformFeeDefaultPercent",
    ),
    gstPercent: expectFiniteNumber(data, "gstPercent"),
    display: {
      launchDate: expectString(display, "launchDate"),
      launchDateTimeIst: expectString(display, "launchDateTimeIst"),
      cutoffDateTimeIst: expectString(display, "cutoffDateTimeIst"),
      promotionPeriodIst: expectString(display, "promotionPeriodIst"),
    },
  };
}

export function getStaticWaitlistPolicySnapshot(): WaitlistPolicySnapshot {
  return {
    timeZone: WAITLIST_POLICY.timeZone,
    launchAt: WAITLIST_POLICY.launchAtIso,
    registrationCutoffAt: WAITLIST_POLICY.registrationCutoffAtIso,
    promotionStartsAt: WAITLIST_POLICY.promotionStartsAtIso,
    promotionEndsAt: WAITLIST_POLICY.promotionEndsAtIso,
    promotionFeePercent: WAITLIST_POLICY.promotionFeePercent,
    regularPlatformFeeDefaultPercent: WAITLIST_POLICY.regularPlatformFeeDefaultPercent,
    gstPercent: WAITLIST_POLICY.gstPercent,
    display: {
      launchDate: WAITLIST_POLICY.launchDate,
      launchDateTimeIst: WAITLIST_POLICY.launchDateTimeIst,
      cutoffDateTimeIst: WAITLIST_POLICY.cutoffDateTimeIst,
      promotionPeriodIst: WAITLIST_POLICY.promotionPeriodIst,
    },
  };
}

/**
 * Fetches canonical policy from the Backend without auth or cookies. Callers
 * should treat failures as recoverable and retain the static SSR/metadata
 * fallback copy.
 */
export async function fetchWaitlistPolicy(): Promise<WaitlistPolicySnapshot> {
  const raw = await apiClient.get<unknown>(WAITLIST_ENDPOINTS.policy, {
    auth: false,
    credentials: "omit",
  });
  return parseWaitlistPolicyResponse(raw);
}

export async function loadWaitlistPolicySnapshot(
  fetcher: () => Promise<WaitlistPolicySnapshot> = fetchWaitlistPolicy,
): Promise<WaitlistPolicyLoadResult> {
  try {
    return { policy: await fetcher(), source: "backend" };
  } catch {
    return { policy: getStaticWaitlistPolicySnapshot(), source: "fallback" };
  }
}
