import { describe, expect, mock, test } from 'bun:test';
import {
  createStripeConnectStatusChecker,
  isStripeConnectReturnUrl,
  restartStripeConnect,
} from './connect';

test('recognizes only Sweep Stripe Connect return links', () => {
  expect(isStripeConnectReturnUrl('sweep://stripe/complete')).toBe(true);
  expect(isStripeConnectReturnUrl('sweep://stripe/refresh')).toBe(true);
  expect(isStripeConnectReturnUrl('https://example.com/stripe/complete')).toBe(false);
});

describe('Stripe Connect return lifecycle', () => {
  test('reports a transient failure and succeeds on a subsequent retry', async () => {
    let attempts = 0;
    const onConnected = mock(() => undefined);
    const onError = mock(() => undefined);
    const check = createStripeConnectStatusChecker({
      loadStatus: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error('temporary outage');
        return true;
      },
      onConnected,
      onError,
    });

    expect(await check()).toBe('error');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(await check()).toBe('connected');
    expect(onConnected).toHaveBeenCalledTimes(1);
  });

  test('opens a newly generated onboarding link on refresh', async () => {
    const open = mock(async () => undefined);
    await expect(
      restartStripeConnect({
        start: async () => ({ url: 'https://connect.stripe.com/new-link' }),
        open,
      }),
    ).resolves.toBe('https://connect.stripe.com/new-link');
    expect(open).toHaveBeenCalledWith('https://connect.stripe.com/new-link');
  });
});
