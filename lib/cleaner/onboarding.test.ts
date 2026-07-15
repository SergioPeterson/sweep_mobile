import { describe, expect, it } from 'bun:test';
import { dollarsToCents } from './onboarding';

describe('mobile cleaner onboarding helpers', () => {
  it('converts dollar UI values to integer cents for API requests', () => {
    expect(dollarsToCents(30)).toBe(3_000);
    expect(dollarsToCents(30.25)).toBe(3_025);
  });
});
