export function isStripeConnectReturnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'sweep:' && parsed.hostname === 'stripe';
  } catch {
    return false;
  }
}
