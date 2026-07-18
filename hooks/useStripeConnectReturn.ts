import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';
import { getCleanerProfile } from '@/lib/api/cleaners';
import {
  createStripeConnectStatusChecker,
  isStripeConnectReturnUrl,
} from '@/lib/stripe/connect';

export function useStripeConnectReturn({
  enabled,
  onConnected,
	onError,
}: {
  enabled: boolean;
  onConnected: () => void;
	onError?: (error: unknown) => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const checkStatus = createStripeConnectStatusChecker({
		loadStatus: async () => {
        const profile = await getCleanerProfile();
			return profile.cleaner.stripeOnboardingComplete;
		},
		onConnected: () => {
			if (!cancelled) onConnected();
		},
		onError: (error) => {
			if (!cancelled) onError?.(error);
		},
	});
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkStatus();
    });
    const linkSubscription = Linking.addEventListener('url', ({ url }) => {
      if (isStripeConnectReturnUrl(url)) void checkStatus();
    });
    return () => {
      cancelled = true;
      appStateSubscription.remove();
      linkSubscription.remove();
    };
  }, [enabled, onConnected, onError]);
}
