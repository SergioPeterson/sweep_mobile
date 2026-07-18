import { describe, expect, it } from 'bun:test';
import { resolveCheckoutPricing } from './holdPricing';

describe('resolveCheckoutPricing', () => {
  it('uses the server customer total after surcharges, discounts, and credits', () => {
    expect(
      resolveCheckoutPricing(
        {
          baseRateCents: 5_000,
          hours: 2,
          subtotalCents: 10_000,
          serviceAddonsCents: 0,
          suppliesProvidedByCleaner: true,
          suppliesSurchargeCents: 1_500,
          recurringDiscountCents: 1_000,
          recurringDiscountBps: 1_000,
          platformFeeCents: 840,
          totalCents: 11_340,
          creditAppliedCents: 2_000,
          customerTotalCents: 9_340,
          cleanerPayoutCents: 10_500,
        },
        1,
        1,
      ),
    ).toEqual({
      subtotalCents: 10_000,
      suppliesSurchargeCents: 1_500,
      recurringDiscountCents: 1_000,
      platformFeeCents: 840,
      creditAppliedCents: 2_000,
      customerTotalCents: 9_340,
    });
  });

  it('uses the local estimate before a hold is prepared', () => {
    expect(resolveCheckoutPricing(undefined, 10_000, 800)).toEqual({
      subtotalCents: 10_000,
      suppliesSurchargeCents: 0,
      recurringDiscountCents: 0,
      platformFeeCents: 800,
      creditAppliedCents: 0,
      customerTotalCents: 10_800,
    });
  });
});
