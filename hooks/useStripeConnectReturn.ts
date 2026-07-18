import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';
import { getCleanerProfile } from '@/lib/api/cleaners';
import { isStripeConnectReturnUrl } from '@/lib/stripe/connect';

export function useStripeConnectReturn({
  enabled,
  onConnected,
}: {
  enabled: boolean;
  onConnected: () => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let checking = false;
    const checkStatus = async () => {
      if (checking) return;
      checking = true;
      try {
        const profile = await getCleanerProfile();
        if (!cancelled && profile.cleaner.stripeOnboardingComplete) onConnected();
      } finally {
        checking = false;
      }
    };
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
  }, [enabled, onConnected]);
}
