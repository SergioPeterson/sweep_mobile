import { describe, expect, it } from 'bun:test';
import { parseReferralCode, parseReferralCodeFromUrl } from './referralCode';

describe('mobile referral code helpers', () => {
  it('normalizes referral codes to the backend contract', () => {
    expect(parseReferralCode(' sweep-25 ')).toBe('SWEEP25');
    expect(parseReferralCode('')).toBeUndefined();
  });

  it('captures referral codes from web and app deep links', () => {
    expect(parseReferralCodeFromUrl('https://sweep.example/signup?ref=friend-25')).toBe('FRIEND25');
    expect(parseReferralCodeFromUrl('sweep://signup?ref=abc123')).toBe('ABC123');
    expect(parseReferralCodeFromUrl('not a url')).toBeUndefined();
  });
});
