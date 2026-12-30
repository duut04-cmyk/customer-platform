export const DOOT_PLATFORM_FEE_PERCENT = 10;
export const GST_PERCENT = 18;

export type DeliveryPricing = {
  thirdPartyCharge: number;
  platformFeePercent: number;
  platformFeeAmount: number;
  subtotal: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
};

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export type CustomerQuoteAmounts = {
  amount: number;
  /** Provider quote amount when `amount` represents the customer payable total. */
  providerQuoteAmount?: number;
  customerPayableAmount?: number;
  platformFeePercent?: number;
  platformFeeAmount?: number;
  gstAmount?: number;
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Prefer the backend's persisted customer pricing when present. `amount` is the
 * provider quote for orchestration quotes and the customer payable for booking
 * quotes; `providerQuoteAmount` disambiguates the latter. Legacy responses
 * without customer pricing retain the default-fee calculation.
 */
export function deliveryPricingFromQuote(quote: CustomerQuoteAmounts): DeliveryPricing {
  const providerQuoteAmount = isFiniteNumber(quote.providerQuoteAmount)
    ? quote.providerQuoteAmount
    : quote.amount;
  const platformFeePercent = isFiniteNumber(quote.platformFeePercent)
    ? quote.platformFeePercent
    : DOOT_PLATFORM_FEE_PERCENT;
  const computed = calculateDeliveryPricing(providerQuoteAmount, platformFeePercent);
  if (!isFiniteNumber(quote.customerPayableAmount)) {
    return computed;
  }
  const platformFeeAmount = isFiniteNumber(quote.platformFeeAmount)
    ? quote.platformFeeAmount
    : computed.platformFeeAmount;
  const gstAmount = isFiniteNumber(quote.gstAmount)
    ? quote.gstAmount
    : computed.gstAmount;
  return {
    thirdPartyCharge: providerQuoteAmount,
    platformFeePercent,
    platformFeeAmount,
    subtotal: roundCurrency(providerQuoteAmount + platformFeeAmount),
    gstPercent: GST_PERCENT,
    gstAmount,
    total: quote.customerPayableAmount,
  };
}

export function calculateDeliveryPricing(
  thirdPartyCharge: number,
  platformFeePercent: number = DOOT_PLATFORM_FEE_PERCENT,
): DeliveryPricing {
  const feePercent = isFiniteNumber(platformFeePercent)
    ? platformFeePercent
    : DOOT_PLATFORM_FEE_PERCENT;
  const platformFeeAmount = roundCurrency(thirdPartyCharge * (feePercent / 100));
  const subtotal = roundCurrency(thirdPartyCharge + platformFeeAmount);
  const gstAmount = roundCurrency(subtotal * (GST_PERCENT / 100));
  const total = roundCurrency(subtotal + gstAmount);

  return {
    thirdPartyCharge,
    platformFeePercent: feePercent,
    platformFeeAmount,
    subtotal,
    gstPercent: GST_PERCENT,
    gstAmount,
    total,
  };
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
