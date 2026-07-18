import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LoadingScreen } from '@/components/ui';
import { getCleanerProfile } from '@/lib/api/cleaners';

export default function StripeConnectCompleteScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['cleaner-profile'], queryFn: getCleanerProfile });
  useEffect(() => {
    if (!profile.data) return;
    void queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] });
    router.replace('/(cleaner)/profile');
  }, [profile.data, queryClient]);
  return <LoadingScreen />;
}
