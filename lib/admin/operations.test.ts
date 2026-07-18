import { expect, test } from 'bun:test';
import {
  formatBonusPeriod,
  getAdminPayoutSummary,
  getBonusDistributionConfirmation,
  getPreviousBonusMonth,
} from './operations';
import type { AdminPayout } from '../api/admin';
import type { AdminBonusPeriod } from '../api/bonuses';

const payout = (
  status: AdminPayout['status'],
  amount: number,
): AdminPayout => ({
  id: `${status}-${amount}`,
  bookingId: null,
  cleanerId: 'cleaner-1',
  cleanerName: 'Alex Cleaner',
  amount,
  currency: 'usd',
  status,
  failureReason: null,
  retryCount: 0,
  stripeTransferId: null,
  scheduledAt: '2026-07-01T00:00:00.000Z',
  processedAt: null,
  createdAt: '2026-07-01T00:00:00.000Z',
});

test('getAdminPayoutSummary separates operational payout totals', () => {
  expect(
    getAdminPayoutSummary([
      payout('succeeded', 5_000),
      payout('failed', 2_500),
      payout('pending', 1_000),
      payout('processing', 1_500),
      payout('cancelled', 400),
    ]),
  ).toEqual({
    succeededCents: 5_000,
    failedCents: 2_500,
    pendingCents: 2_500,
    failedCount: 1,
  });
});

test('getPreviousBonusMonth handles January rollover', () => {
  expect(getPreviousBonusMonth(new Date(2026, 0, 15))).toEqual({
    year: 2025,
    month: 12,
  });
  expect(getPreviousBonusMonth(new Date(2026, 6, 15))).toEqual({
    year: 2026,
    month: 6,
  });
});

test('bonus period presentation identifies the irreversible transfer', () => {
  const period: AdminBonusPeriod = {
    id: 'period-1',
    type: 'monthly',
    year: 2026,
    month: 6,
    gmvCents: 1_000_000,
    poolAmountCents: 15_000,
    status: 'pending',
    awardCount: 3,
    totalDistributedCents: 0,
  };
  expect(formatBonusPeriod(period)).toBe('June 2026');
  expect(getBonusDistributionConfirmation(period)).toContain(
    'June 2026 bonuses totaling $150.00 across 3 awards',
  );
});
