import { describe, expect, test } from 'bun:test';
import { describeTransitionMetadata, formatBookingStatus } from './bookingHistory';

describe('admin booking history presentation', () => {
  test('formats machine statuses for staff', () => {
    expect(formatBookingStatus('cancelled_by_cleaner')).toBe('Cancelled By Cleaner');
    expect(formatBookingStatus(null)).toBe('Created');
  });

  test('describes a reschedule without dumping raw JSON', () => {
    expect(describeTransitionMetadata({
      previousStartTime: '2026-07-20T10:00:00Z',
      newStartTime: '2026-07-21T10:00:00Z',
    })).toContain('Moved from');
  });
});
