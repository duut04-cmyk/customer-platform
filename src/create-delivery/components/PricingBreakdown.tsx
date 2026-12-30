import { formatInr, type DeliveryPricing } from "@/deliveries/pricing";

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return String(Math.round(value * 100) / 100);
}

type PricingBreakdownProps = {
  pricing: DeliveryPricing;
  className?: string;
  showNote?: boolean;
  heading?: string;
  embedded?: boolean;
  variant?: "default" | "order-summary";
};

function PricingLine({
  label,
  helper,
  value,
  bold = false,
}: {
  label: string;
  helper?: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p
          className={
            bold
              ? "text-body font-semibold text-foreground"
              : "text-body text-foreground"
          }
        >
          {label}
        </p>
        {helper && (
          <p className="mt-0.5 text-caption text-muted-foreground">{helper}</p>
        )}
      </div>
      <p
        className={`shrink-0 tabular-nums ${
          bold ? "text-body-lg font-bold text-foreground" : "text-body text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function PricingBreakdown({
  pricing,
  className = "",
  showNote = false,
  heading = "Price breakdown",
  embedded = false,
  variant = "default",
}: PricingBreakdownProps) {
  const isOrderSummary = variant === "order-summary";
  const resolvedHeading = isOrderSummary ? heading || "Order summary" : heading;
  const feePercent = formatPercent(pricing.platformFeePercent);
  const gstPercent = formatPercent(pricing.gstPercent);

  const content = (
    <>
      {!embedded && (
        <h3
          id="delivery-pricing-heading"
          className="text-body-lg font-bold text-foreground"
        >
          {resolvedHeading}
        </h3>
      )}

      {embedded && !isOrderSummary && (
        <h3 className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
          {resolvedHeading}
        </h3>
      )}

      {embedded && isOrderSummary && (
        <h3 className="text-body font-semibold text-foreground">{resolvedHeading}</h3>
      )}

      <dl
        className={`space-y-4 ${embedded ? "mt-4" : "mt-5"}`}
        aria-labelledby={embedded ? undefined : "delivery-pricing-heading"}
      >
        <PricingLine
          label="Delivery charge"
          helper="Charged by delivery partner"
          value={formatInr(pricing.thirdPartyCharge)}
        />
        <PricingLine
          label={isOrderSummary ? `Platform fee (${feePercent}%)` : "Doot platform fee"}
          helper={isOrderSummary ? undefined : `${feePercent}% platform fee`}
          value={formatInr(pricing.platformFeeAmount)}
        />
        <PricingLine
          label="GST"
          helper={isOrderSummary ? undefined : `${gstPercent}% GST`}
          value={formatInr(pricing.gstAmount)}
        />
        {isOrderSummary ? (
          <div className="rounded-lg bg-blue-50 px-4 py-3">
            <PricingLine label="Total" value={formatInr(pricing.total)} bold />
          </div>
        ) : (
          <div className="border-t border-border pt-4">
            <PricingLine label="Total" value={formatInr(pricing.total)} bold />
          </div>
        )}
      </dl>

      {showNote && (
        <p className="mt-4 text-caption leading-relaxed text-muted-foreground">
          Nothing is booked until you confirm. The delivery charge is set by the
          delivery partner. Doot adds a {feePercent}% platform fee. GST is calculated at{" "}
          {gstPercent}%.
        </p>
      )}
    </>
  );

  if (embedded) {
    return <div className={className}>{content}</div>;
  }

  return (
    <section
      className={`rounded-xl border border-border bg-background p-6 shadow-sm ${className}`}
      aria-labelledby="delivery-pricing-heading"
    >
      {content}
    </section>
  );
}
