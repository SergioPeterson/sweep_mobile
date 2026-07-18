import { describe, expect, it } from 'bun:test';
import { getBookingPriceBreakdown } from './pricing';

describe('getBookingPriceBreakdown', () => {
  it('keeps API dollar amounts in dollars', () => {
    expect(
      getBookingPriceBreakdown({
        total: 108,
        hours: 2,
        pricing: {
          subtotal: 100,
          platformFee: 8,
          creditApplied: 0,
        },
      }),
    ).toEqual({
      subtotal: 100,
      platformFee: 8,
      creditApplied: 0,
      total: 108,
      hourlyRate: 50,
    });
  });

  it('uses a dollar-based estimate for older responses without pricing', () => {
    expect(
      getBookingPriceBreakdown({ total: 108, hours: 2 }),
    ).toEqual({
      subtotal: 100,
      platformFee: 8,
      creditApplied: 0,
      total: 108,
      hourlyRate: 50,
    });
  });
});
