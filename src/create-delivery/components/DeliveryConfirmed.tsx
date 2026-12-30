"use client";

import { CREATE_DELIVERY_GRID } from "@/dashboard/components/layout";
import type { BookingResult, DeliveryFormData } from "../types";
import ConfirmedDeliveryOverviewCard from "./ConfirmedDeliveryOverviewCard";
import ConfirmedDeliverySummaryCard from "./ConfirmedDeliverySummaryCard";
import ConfirmedWhatHappensNextCard from "./ConfirmedWhatHappensNextCard";
import PricingBreakdown from "./PricingBreakdown";

type DeliveryConfirmedProps = {
  booking: BookingResult;
  formData: DeliveryFormData;
};

function headerCopy(booking: BookingResult): {
  title: string;
  body: string;
  mark: string;
} {
  if (booking.confirmationState === "UNDER_REVIEW") {
    return {
      title: "Your delivery is being reviewed",
      body:
        booking.customerMessage ??
        "Your delivery confirmation is taking longer than expected. We will update you shortly.",
      mark: "…",
    };
  }
  if (booking.confirmationState === "CONFIRMING") {
    return {
      title: "Confirming your delivery",
      body:
        booking.customerMessage ??
        "Your delivery confirmation is taking longer than expected. Please keep this page for your reference.",
      mark: "…",
    };
  }
  return {
    title: "Delivery booked",
    body: "Your delivery has been successfully booked.",
    mark: "✓",
  };
}

export function DeliveryConfirmedHeader({ booking }: { booking?: BookingResult }) {
  const copy = headerCopy(
    booking ?? {
      deliveryId: "",
      recommendation: {
        serviceId: "",
        serviceName: "",
        thirdPartyCharge: 0,
        estimatedPickup: "",
        estimatedDelivery: "",
        pricing: {
          thirdPartyCharge: 0,
          platformFeePercent: 0,
          platformFeeAmount: 0,
          subtotal: 0,
          gstPercent: 0,
          gstAmount: 0,
          total: 0,
        },
        tagline: "",
        serviceType: "",
        pickupAvailability: "",
        deliveryEta: "",
      },
      confirmationState: "CONFIRMED",
    },
  );
  return (
    <div className="flex items-start gap-4">
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-bold text-accent-foreground"
        aria-hidden="true"
      >
        {copy.mark}
      </div>
      <div className="space-y-1 pt-0.5">
        <h2 className="text-heading font-bold tracking-tight text-foreground md:text-heading-md">
          {copy.title}
        </h2>
        <p className="text-body text-muted-foreground">{copy.body}</p>
      </div>
    </div>
  );
}

export default function DeliveryConfirmed({
  booking,
  formData,
}: DeliveryConfirmedProps) {
  const { recommendation } = booking;
  const isConfirmed =
    booking.confirmationState !== "CONFIRMING" &&
    booking.confirmationState !== "UNDER_REVIEW";

  return (
    <div className={`grid gap-4 xl:items-start xl:gap-x-5 ${CREATE_DELIVERY_GRID}`}>
      <div className="flex flex-col gap-4">
        <DeliveryConfirmedHeader booking={booking} />
        <ConfirmedDeliveryOverviewCard booking={booking} formData={formData} />
        {(booking.assignedCourierName || booking.awbCode) && (
          <section className="rounded-xl border border-border bg-background p-4 shadow-sm md:p-5">
            <p className="text-body font-semibold text-foreground">Courier details</p>
            {booking.assignedCourierName ? (
              <p className="mt-1.5 text-small text-muted-foreground">
                Assigned courier: {booking.assignedCourierName}
              </p>
            ) : null}
            {booking.awbCode ? (
              <p className="mt-1 text-small text-muted-foreground">
                AWB: {booking.awbCode}
              </p>
            ) : null}
          </section>
        )}
        {isConfirmed ? (
          <section className="rounded-xl border border-border bg-background p-4 shadow-sm md:p-5">
            <p className="text-body font-semibold text-foreground">Driver assignment</p>
            <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">
              A delivery partner will be assigned before pickup. You can track driver
              details on the delivery tracking page once assigned.
            </p>
          </section>
        ) : null}
      </div>

      <aside className="flex flex-col gap-4">
        <PricingBreakdown
          pricing={recommendation.pricing}
          showNote={false}
          heading="Price breakdown"
        />
        <ConfirmedDeliverySummaryCard
          data={formData}
          serviceName={recommendation.serviceName}
        />
        {isConfirmed ? <ConfirmedWhatHappensNextCard /> : null}
      </aside>
    </div>
  );
}
