import { useEffect } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { LoadingScreen } from '@/components/ui';

export default function StripeConnectRefreshScreen() {
  useEffect(() => {
    Alert.alert('Stripe setup needs attention', 'Restart Stripe setup to continue.');
    router.replace('/(cleaner)/profile');
  }, []);
  return <LoadingScreen />;
}
