import type { BonusPeriod } from '../api/bonuses';

export function formatBonusPeriod(period: BonusPeriod): string {
  if (period.type === 'yearly' || !period.month) return String(period.year);

  return new Date(Date.UTC(period.year, period.month - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
