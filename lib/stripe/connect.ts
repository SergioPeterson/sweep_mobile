export function isStripeConnectReturnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'sweep:' && parsed.hostname === 'stripe';
  } catch {
    return false;
  }
}

export type StripeConnectCheckResult = 'connected' | 'pending' | 'error' | 'checking';

export function createStripeConnectStatusChecker({
  loadStatus,
  onConnected,
  onPending,
  onError,
}: {
  loadStatus: () => Promise<boolean>;
  onConnected: () => void;
  onPending?: () => void;
  onError?: (error: unknown) => void;
}) {
  let checking = false;
  return async (): Promise<StripeConnectCheckResult> => {
    if (checking) return 'checking';
    checking = true;
    try {
      const connected = await loadStatus();
      if (connected) {
        onConnected();
        return 'connected';
      }
      onPending?.();
      return 'pending';
    } catch (error) {
      onError?.(error);
      return 'error';
    } finally {
      checking = false;
    }
  };
}

export async function restartStripeConnect({
  start,
  open,
}: {
  start: () => Promise<{ url: string }>;
  open: (url: string) => Promise<unknown>;
}) {
  const { url } = await start();
  await open(url);
  return url;
}
