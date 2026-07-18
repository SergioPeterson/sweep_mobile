import type { Booking } from '../api/bookings';

export interface CustomerBookingActionState {
  canConfirm: boolean;
  canReview: boolean;
  canTip: boolean;
  canDispute: boolean;
}

export function getCustomerBookingActionState(
  booking: Booking,
  nowMs: number = Date.now(),
): CustomerBookingActionState {
  const isCompleted = booking.status === 'completed';

  return {
    canConfirm: isCompleted && !booking.customerConfirmed,
    canReview: isCompleted && !booking.reviewId,
    canTip:
      isCompleted &&
      !booking.tip &&
      Boolean(
        booking.canTipUntil &&
          new Date(booking.canTipUntil).getTime() > nowMs,
      ),
    canDispute:
      (isCompleted || booking.status === 'in_progress') && !booking.dispute,
  };
}

export function getTipPresets(totalCents: number): Array<{
  percent: 15 | 20 | 25;
  amountCents: number;
}> {
  return ([15, 20, 25] as const).map((percent) => ({
    percent,
    amountCents: Math.max(100, Math.round((totalCents * percent) / 100)),
  }));
}

export function parseCustomTipCents(
  value: string,
  bookingTotalCents: number,
): number | null {
  const amountCents = Math.round(Number(value) * 100);
  if (
    !Number.isFinite(amountCents) ||
    amountCents < 100 ||
    amountCents > bookingTotalCents
  ) {
    return null;
  }
  return amountCents;
}
