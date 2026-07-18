import type { HoldPricing } from '../api/bookings';

export interface CheckoutPricing {
  subtotalCents: number;
  suppliesSurchargeCents: number;
  recurringDiscountCents: number;
  platformFeeCents: number;
  creditAppliedCents: number;
  customerTotalCents: number;
}

export function resolveCheckoutPricing(
  pricing: HoldPricing | undefined,
  estimatedSubtotalCents: number,
  estimatedPlatformFeeCents: number,
): CheckoutPricing {
  if (pricing) {
    return {
      subtotalCents: pricing.subtotalCents,
      suppliesSurchargeCents: pricing.suppliesSurchargeCents,
      recurringDiscountCents: pricing.recurringDiscountCents,
      platformFeeCents: pricing.platformFeeCents,
      creditAppliedCents: pricing.creditAppliedCents,
      customerTotalCents: pricing.customerTotalCents,
    };
  }

  return {
    subtotalCents: estimatedSubtotalCents,
    suppliesSurchargeCents: 0,
    recurringDiscountCents: 0,
    platformFeeCents: estimatedPlatformFeeCents,
    creditAppliedCents: 0,
    customerTotalCents: estimatedSubtotalCents + estimatedPlatformFeeCents,
  };
}
