import { describe, expect, it } from 'bun:test';
import { formatBonusPeriod } from './presentation';

describe('bonus period presentation', () => {
  it('formats monthly and yearly periods', () => {
    expect(formatBonusPeriod({ id: '1', type: 'monthly', year: 2026, month: 7, gmvCents: 0, poolAmountCents: 0, status: 'pending' })).toBe('July 2026');
    expect(formatBonusPeriod({ id: '2', type: 'yearly', year: 2026, month: null, gmvCents: 0, poolAmountCents: 0, status: 'pending' })).toBe('2026');
  });
});
