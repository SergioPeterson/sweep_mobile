interface BookingPricingInput {
  total: number;
  hours: number;
  pricing?: {
    subtotal: number;
    platformFee: number;
    creditApplied?: number;
  };
}

export interface BookingPriceBreakdown {
  subtotal: number;
  platformFee: number;
  creditApplied: number;
  total: number;
  hourlyRate: number;
}

export function getBookingPriceBreakdown({
  total,
  hours,
  pricing,
}: BookingPricingInput): BookingPriceBreakdown {
  const subtotal = pricing?.subtotal ?? total / 1.08;
  const platformFee = pricing?.platformFee ?? total - subtotal;

  return {
    subtotal,
    platformFee,
    creditApplied: pricing?.creditApplied ?? 0,
    total,
    hourlyRate: hours > 0 ? subtotal / hours : 0,
  };
}
