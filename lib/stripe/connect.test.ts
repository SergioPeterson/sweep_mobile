import { expect, test } from 'bun:test';
import { isStripeConnectReturnUrl } from './connect';

test('recognizes only Sweep Stripe Connect return links', () => {
  expect(isStripeConnectReturnUrl('sweep://stripe/complete')).toBe(true);
  expect(isStripeConnectReturnUrl('sweep://stripe/refresh')).toBe(true);
  expect(isStripeConnectReturnUrl('https://example.com/stripe/complete')).toBe(false);
});
