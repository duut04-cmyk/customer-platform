import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  getStaticWaitlistPolicySnapshot,
  loadWaitlistPolicySnapshot,
} from "@/api/waitlist/waitlistPolicy";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function read(relativePath: string): string {
  return readFileSync(path.join(root, relativePath), "utf8");
}

describe("waitlist SSR static policy fallback contract", () => {
  it("identifies SSR/metadata copy as explicit static fallback rather than backend retrieval", async () => {
    const fallback = getStaticWaitlistPolicySnapshot();
    expect(fallback).toEqual({
      timeZone: "Asia/Kolkata",
      launchAt: "2027-01-12T18:30:00.000Z",
      registrationCutoffAt: "2027-01-12T18:29:59.000Z",
      promotionStartsAt: "2027-01-12T18:30:00.000Z",
      promotionEndsAt: "2027-04-12T18:30:00.000Z",
      promotionFeePercent: 5,
      regularPlatformFeeDefaultPercent: 10,
      gstPercent: 18,
      display: {
        launchDate: "January 13, 2027",
        launchDateTimeIst: "January 13, 2027, 00:00:00 IST",
        cutoffDateTimeIst: "January 12, 2027, 23:59:59 IST",
        promotionPeriodIst: "January 13, 2027 through April 12, 2027 inclusive IST",
      },
    });
    await expect(
      loadWaitlistPolicySnapshot(async () => {
        throw new Error("backend unavailable");
      }),
    ).resolves.toEqual({ policy: fallback, source: "fallback" });
  });

  it("keeps the statically prerendered waitlist route and UI on deterministic local policy constants", () => {
    const page = read("src/app/(public)/waitlist/page.tsx");
    const index = read("src/waitlist/index.tsx");
    const hero = read("src/waitlist/components/WaitlistHero.tsx");
    const promotion = read("src/waitlist/components/WaitlistPromotionPanel.tsx");
    const form = read("src/waitlist/components/WaitlistRegistrationForm.tsx");
    expect(page).toContain("WAITLIST_DISPLAY_COPY");
    expect(page).not.toContain("fetchWaitlistPolicy");
    expect(page).not.toContain("loadWaitlistPolicySnapshot");
    for (const source of [index, hero, promotion, form]) {
      expect(source).not.toContain("fetchWaitlistPolicy");
      expect(source).not.toContain("loadWaitlistPolicySnapshot");
      expect(source).not.toContain("/waitlist/policy");
    }
  });
});
