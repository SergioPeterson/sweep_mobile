import { describe, expect, test } from 'bun:test';
import {
  getCustomerBookingActionState,
  getTipPresets,
  parseCustomTipCents,
} from './customerActions';
import type { Booking } from '../api/bookings';

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'booking-1',
  customerId: 'customer-1',
  cleanerId: 'cleaner-1',
  status: 'completed',
  startTime: '2026-07-17T17:00:00.000Z',
  endTime: '2026-07-17T20:00:00.000Z',
  total: 10_800,
  address: {
    street: '123 Main St',
    city: 'San Francisco',
    state: 'CA',
    zip: '94102',
  },
  createdAt: '2026-07-01T17:00:00.000Z',
  canTipUntil: '2026-07-25T00:00:00.000Z',
  ...overrides,
});

describe('getCustomerBookingActionState', () => {
  test('enables the post-clean actions for an unconfirmed completed booking', () => {
    expect(
      getCustomerBookingActionState(
        booking(),
        new Date('2026-07-20T00:00:00.000Z').getTime(),
      ),
    ).toEqual({
      canConfirm: true,
      canReview: true,
      canTip: true,
      canDispute: true,
    });
  });

  test('does not offer duplicate actions', () => {
    expect(
      getCustomerBookingActionState(
        booking({
          customerConfirmed: true,
          reviewId: 'review-1',
          tip: {
            id: 'tip-1',
            amount: 20,
            status: 'succeeded',
            payoutStatus: 'succeeded',
            createdAt: '2026-07-18T00:00:00.000Z',
          },
          dispute: {
            id: 'dispute-1',
            status: 'open',
            reason: 'Quality',
            category: 'quality',
            details: 'The kitchen was not cleaned.',
            photoUrls: [],
            createdAt: '2026-07-18T00:00:00.000Z',
          },
        }),
        new Date('2026-07-26T00:00:00.000Z').getTime(),
      ),
    ).toEqual({
      canConfirm: false,
      canReview: false,
      canTip: false,
      canDispute: false,
    });
  });
});

test('getTipPresets calculates 15, 20, and 25 percent in cents', () => {
  expect(getTipPresets(10_800)).toEqual([
    { percent: 15, amountCents: 1_620 },
    { percent: 20, amountCents: 2_160 },
    { percent: 25, amountCents: 2_700 },
  ]);
});

test('parseCustomTipCents enforces the backend one-dollar and booking-total limits', () => {
  expect(parseCustomTipCents('12.34', 10_800)).toBe(1_234);
  expect(parseCustomTipCents('0.99', 10_800)).toBeNull();
  expect(parseCustomTipCents('109', 10_800)).toBeNull();
  expect(parseCustomTipCents('nope', 10_800)).toBeNull();
});
