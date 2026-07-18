import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, LoadingScreen } from '@/components/ui';
import { getCleanerProfile } from '@/lib/api/cleaners';
import { colors } from '@/lib/constants/colors';

export default function StripeConnectCompleteScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ['cleaner-profile'],
    queryFn: getCleanerProfile,
    retry: 2,
    refetchInterval: (query) =>
      query.state.data?.cleaner.stripeOnboardingComplete ? false : 2_000,
  });

  const connected = profile.data?.cleaner.stripeOnboardingComplete === true;
  useEffect(() => {
    if (!connected) return;
    void queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] });
    router.replace('/(cleaner)/profile');
  }, [connected, queryClient]);

  if (profile.isLoading || connected) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {profile.isError ? 'Could not verify Stripe setup' : 'Stripe is still finishing setup'}
      </Text>
      <Text style={styles.body}>
        {profile.isError
          ? 'Check your connection and try again. Your progress in Stripe is saved.'
          : 'This can take a few seconds after onboarding. You can check again or return to your profile.'}
      </Text>
      <Button
        title="Check again"
        onPress={() => void profile.refetch()}
        loading={profile.isFetching}
      />
      <Button
        title="Return to profile"
        variant="secondary"
        onPress={() => router.replace('/(cleaner)/profile')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: colors.background,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  body: { fontSize: 16, lineHeight: 24, color: colors.muted },
});
