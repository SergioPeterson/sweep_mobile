import { describe, expect, it } from 'bun:test';
import { buildCustomerCleanerSearchParams } from './searchFilters';

const baseFilters = {
  lat: 37.7749,
  lng: -122.4194,
  date: '2026-07-16',
  duration: 3,
  sortBy: 'distance' as const,
  minRating: 0,
  selectedServices: [] as string[],
  petFriendlyOnly: false,
};

describe('mobile customer cleaner search filters', () => {
  it('converts the dollar max-rate UI value to integer cents', () => {
    expect(
      buildCustomerCleanerSearchParams({
        ...baseFilters,
        maxRateDollars: 30,
      }),
    ).toMatchObject({ maxRate: 3_000 });
  });

  it('omits the max-rate filter when the user selects Any', () => {
    expect(
      buildCustomerCleanerSearchParams({
        ...baseFilters,
        maxRateDollars: 150,
      }).maxRate,
    ).toBeUndefined();
  });

  it('passes the pet-friendly filter only when selected', () => {
    expect(
      buildCustomerCleanerSearchParams({
        ...baseFilters,
        maxRateDollars: 150,
        petFriendlyOnly: true,
      }).petFriendlyOnly,
    ).toBe(true);
  });
});
