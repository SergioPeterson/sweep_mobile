import { describe, expect, it } from 'bun:test';
import { getMobileRouteForNotificationLink } from '@/lib/navigation/links';

describe('mobile notification link routing', () => {
  it('maps customer booking detail links into the mobile booking detail route', () => {
    expect(getMobileRouteForNotificationLink('/customer/bookings/booking_123')).toBe(
      '/(customer)/booking/booking_123',
    );
  });

  it('maps booking message links into the role-specific mobile thread', () => {
    expect(
      getMobileRouteForNotificationLink(
        'https://app.sweepcleaning.com/customer/bookings/booking_123/messages',
      ),
    ).toBe('/(customer)/booking/booking_123/messages');
    expect(
      getMobileRouteForNotificationLink('/cleaner/bookings/booking_123/messages'),
    ).toBe('/(cleaner)/booking/booking_123/messages');
  });

  it('maps settings and notification inbox links for each role', () => {
    expect(getMobileRouteForNotificationLink('/customer/settings')).toBe(
      '/(customer)/settings',
    );
    expect(getMobileRouteForNotificationLink('/customer/notifications')).toBe(
      '/(customer)/notifications',
    );
    expect(getMobileRouteForNotificationLink('/cleaner/settings')).toBe(
      '/(cleaner)/settings',
    );
    expect(getMobileRouteForNotificationLink('/cleaner/notifications')).toBe(
      '/(cleaner)/notifications',
    );
		expect(getMobileRouteForNotificationLink('/cleaner/earnings')).toBe(
			'/(cleaner)/earnings',
		);
  });

  it('returns null for unsupported links', () => {
    expect(getMobileRouteForNotificationLink('/admin/bookings/booking_123')).toBeNull();
    expect(getMobileRouteForNotificationLink(null)).toBeNull();
  });

  it('maps admin notification links into mobile operations routes', () => {
    expect(getMobileRouteForNotificationLink('/admin/notifications')).toBe('/(admin)/notifications');
    expect(getMobileRouteForNotificationLink('/admin/users')).toBe('/(admin)/users');
    expect(getMobileRouteForNotificationLink('/admin/bookings/booking-1/messages')).toBe('/(admin)/booking/booking-1/messages');
  });
});
