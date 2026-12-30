import { describe, expect, it } from "vitest";
import {
  calculateDeliveryPricing,
  DOOT_PLATFORM_FEE_PERCENT,
  GST_PERCENT,
  deliveryPricingFromQuote,
} from "./pricing";

/** Golden totals for provider quote ₹150 (must match backend customer-delivery-pricing). */
const GOLDEN_PROVIDER_QUOTE = 150;
const GOLDEN_PLATFORM_FEE = 15;
const GOLDEN_GST = 29.7;
const GOLDEN_CUSTOMER_PAYABLE = 194.7;

describe("delivery pricing parity with backend", () => {
  it("uses the documented fee and GST constants", () => {
    expect(DOOT_PLATFORM_FEE_PERCENT).toBe(10);
    expect(GST_PERCENT).toBe(18);
  });

  it("matches backend customer payable for a provider quote", () => {
    const frontend = calculateDeliveryPricing(GOLDEN_PROVIDER_QUOTE);
    expect(frontend.total).toBe(GOLDEN_CUSTOMER_PAYABLE);
    expect(frontend.platformFeeAmount).toBe(GOLDEN_PLATFORM_FEE);
    expect(frontend.gstAmount).toBe(GOLDEN_GST);
  });

  it("prefers server quote payable fields when mapping orchestration", () => {
    const pricing = deliveryPricingFromQuote({
      amount: GOLDEN_PROVIDER_QUOTE,
      customerPayableAmount: GOLDEN_CUSTOMER_PAYABLE,
      platformFeeAmount: GOLDEN_PLATFORM_FEE,
      gstAmount: GOLDEN_GST,
    });
    expect(pricing.total).toBe(GOLDEN_CUSTOMER_PAYABLE);
  });

  it("uses persisted backend percent and amounts for an eligible 5% waitlist promotion", () => {
    const pricing = deliveryPricingFromQuote({
      amount: 150,
      customerPayableAmount: 185.85,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      gstAmount: 28.35,
    });
    expect(pricing).toMatchObject({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      gstAmount: 28.35,
      total: 185.85,
    });
  });

  it("uses backend providerQuoteAmount when booking quote amount is customer payable", () => {
    const pricing = deliveryPricingFromQuote({
      amount: 185.85,
      providerQuoteAmount: 150,
      customerPayableAmount: 185.85,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      gstAmount: 28.35,
    });
    expect(pricing).toMatchObject({
      thirdPartyCharge: 150,
      platformFeePercent: 5,
      platformFeeAmount: 7.5,
      gstAmount: 28.35,
      total: 185.85,
    });
  });

  it("matches backend Rs 1,000 promotional 5% and regular 10% totals", () => {
    expect(
      deliveryPricingFromQuote({
        amount: 1000,
        customerPayableAmount: 1239,
        platformFeePercent: 5,
        platformFeeAmount: 50,
        gstAmount: 189,
      }),
    ).toEqual({
      thirdPartyCharge: 1000,
      platformFeePercent: 5,
      platformFeeAmount: 50,
      subtotal: 1050,
      gstPercent: 18,
      gstAmount: 189,
      total: 1239,
    });
    expect(
      deliveryPricingFromQuote({
        amount: 1000,
        customerPayableAmount: 1298,
        platformFeePercent: 10,
        platformFeeAmount: 100,
        gstAmount: 198,
      }),
    ).toEqual({
      thirdPartyCharge: 1000,
      platformFeePercent: 10,
      platformFeeAmount: 100,
      subtotal: 1100,
      gstPercent: 18,
      gstAmount: 198,
      total: 1298,
    });
  });

  it("supports runtime-configured regular platform fee percentages", () => {
    const pricing = deliveryPricingFromQuote({
      amount: 100,
      customerPayableAmount: 141.6,
      platformFeePercent: 20,
      platformFeeAmount: 20,
      gstAmount: 21.6,
    });
    expect(pricing).toMatchObject({
      thirdPartyCharge: 100,
      platformFeePercent: 20,
      platformFeeAmount: 20,
      gstAmount: 21.6,
      total: 141.6,
    });
  });
});
