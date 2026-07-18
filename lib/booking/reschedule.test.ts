import { describe, expect, test } from 'bun:test';
import {
  buildUpcomingRescheduleDates,
  getRescheduleWarning,
} from './reschedule';

describe('mobile booking reschedule helpers', () => {
  test('builds consecutive future dates from a fixed clock', () => {
    expect(buildUpcomingRescheduleDates(3, new Date('2026-07-17T12:00:00Z'))).toEqual([
      '2026-07-18',
      '2026-07-19',
      '2026-07-20',
    ]);
  });

  test('warns for a first reschedule inside 24 hours', () => {
    expect(getRescheduleWarning('2026-07-18T10:00:00Z', 0, new Date('2026-07-17T12:00:00Z').getTime())).toContain('still free');
  });

  test('does not warn outside the late window', () => {
    expect(getRescheduleWarning('2026-07-20T10:00:00Z', 1, new Date('2026-07-17T12:00:00Z').getTime())).toBeNull();
  });
});
