import type { Metadata } from "next";
import { Suspense } from "react";
import WaitlistPageContent from "@/waitlist";
import { WAITLIST_DISPLAY_COPY } from "@/waitlist/waitlistCopy";

const waitlistDescription = `Join the Doot waitlist for updates ahead of our ${WAITLIST_DISPLAY_COPY.launchDate} (${WAITLIST_DISPLAY_COPY.launchDateTimeIst}) launch. Eligible waitlist registrants receive a ${WAITLIST_DISPLAY_COPY.promotionFeePercent}% platform fee for ${WAITLIST_DISPLAY_COPY.promotionPeriodIst}. Otherwise the ${WAITLIST_DISPLAY_COPY.regularFeeDescription} applies. Taxes: ${WAITLIST_DISPLAY_COPY.gstDescription}. Registration cutoff: ${WAITLIST_DISPLAY_COPY.cutoffDateTimeIst}.`;

export const metadata: Metadata = {
  title: "Join the Waitlist | Doot",
  description: waitlistDescription,
  openGraph: {
    title: `Join the Doot waitlist — Launching ${WAITLIST_DISPLAY_COPY.launchDate}`,
    description: waitlistDescription,
    type: "website",
    siteName: "Doot",
  },
  twitter: {
    card: "summary_large_image",
    title: `Join the Doot waitlist — Launching ${WAITLIST_DISPLAY_COPY.launchDate}`,
    description: waitlistDescription,
  },
};

export default function WaitlistRoutePage() {
  return (
    <Suspense fallback={null}>
      <WaitlistPageContent />
    </Suspense>
  );
}
