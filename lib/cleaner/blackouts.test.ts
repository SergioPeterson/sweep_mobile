import { describe, expect, it } from 'bun:test';
import { buildHourlyBlackout, findHourlyBlackout } from './blackouts';

describe('cleaner blackout helpers', () => {
  it('builds one-hour date-specific blackout ranges', () => {
    const range = buildHourlyBlackout(new Date(2026, 6, 20), 14);
    expect(new Date(range.startTime).getHours()).toBe(14);
    expect(new Date(range.endTime).getHours()).toBe(15);
  });

  it('finds the blackout for the selected local hour', () => {
    const date = new Date(2026, 6, 20);
    const range = buildHourlyBlackout(date, 10);
    const blackout = { id: 'block-1', ...range, reason: null };
    expect(findHourlyBlackout([blackout], date, 10)?.id).toBe('block-1');
    expect(findHourlyBlackout([blackout], date, 11)).toBeUndefined();
  });
});
