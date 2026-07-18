import type { AdminPayout } from '../api/admin';
import type { AdminBonusPeriod } from '../api/bonuses';

export function getAdminPayoutSummary(payouts: AdminPayout[]): {
  succeededCents: number;
  failedCents: number;
  pendingCents: number;
  failedCount: number;
} {
  return payouts.reduce(
    (summary, payout) => {
      if (payout.status === 'succeeded') {
        summary.succeededCents += payout.amount;
      } else if (payout.status === 'failed') {
        summary.failedCents += payout.amount;
        summary.failedCount += 1;
      } else if (payout.status === 'pending' || payout.status === 'processing') {
        summary.pendingCents += payout.amount;
      }
      return summary;
    },
    { succeededCents: 0, failedCents: 0, pendingCents: 0, failedCount: 0 },
  );
}

export function getPreviousBonusMonth(now: Date): {
  year: number;
  month: number;
} {
  const month = now.getMonth();
  return month === 0
    ? { year: now.getFullYear() - 1, month: 12 }
    : { year: now.getFullYear(), month };
}

export function formatBonusPeriod(period: AdminBonusPeriod): string {
  if (!period.month) return String(period.year);
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    new Date(period.year, period.month - 1, 1),
  );
}

export function getBonusDistributionConfirmation(
  period: AdminBonusPeriod,
): string {
  return `Distribute ${formatBonusPeriod(period)} bonuses totaling $${(
    period.poolAmountCents / 100
  ).toFixed(2)} across ${period.awardCount} awards? Stripe transfers cannot be undone here.`;
}
