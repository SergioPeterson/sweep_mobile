import { describe, expect, it } from 'bun:test';
import {
  dollarsToCents,
  isValidBackgroundCheckDateOfBirth,
  toCleanerProfilePayload,
} from './onboarding';

describe('mobile cleaner onboarding helpers', () => {
  it('converts dollar UI values to integer cents for API requests', () => {
    expect(dollarsToCents(30)).toBe(3_000);
    expect(dollarsToCents(30.25)).toBe(3_025);
  });

  it('validates the background check date format', () => {
    expect(isValidBackgroundCheckDateOfBirth('1992-04-10')).toBe(true);
    expect(isValidBackgroundCheckDateOfBirth('04/10/1992')).toBe(false);
  });

  it('converts cleaner supply pricing to cents', () => {
    const payload = toCleanerProfilePayload({
      bio: 'Experienced cleaner',
      baseRateDollars: 50,
      minHours: 2,
      serviceRadiusMiles: 10,
      locationZip: '94103',
      locationLat: 37.77,
      locationLng: -122.41,
      services: ['standard'],
      petFriendly: true,
      bringsOwnSupplies: true,
      suppliesSurchargeDollars: 12.5,
      homeSizePrices: [{ bedrooms: 2, bathrooms: 1, flatPriceDollars: 140 }],
    });
    expect(payload).toMatchObject({
      petFriendly: true,
      bringsOwnSupplies: true,
      suppliesSurcharge: 1_250,
      homeSizePrices: [{ bedrooms: 2, bathrooms: 1, flatPrice: 14_000 }],
    });
  });
});
