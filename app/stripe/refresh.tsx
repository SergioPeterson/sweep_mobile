import { useEffect } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, LoadingScreen } from '@/components/ui';
import { startStripeConnect } from '@/lib/api/cleaners';
import { colors } from '@/lib/constants/colors';
import { restartStripeConnect } from '@/lib/stripe/connect';

export default function StripeConnectRefreshScreen() {
  const restart = useMutation({
    mutationFn: () =>
      restartStripeConnect({ start: startStripeConnect, open: Linking.openURL }),
  });

  useEffect(() => {
    restart.mutate();
  }, []);

  if (restart.isPending || restart.isIdle || restart.isSuccess) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Stripe setup link expired</Text>
      <Text style={styles.body}>
        We could not open a replacement link. Check your connection and try again.
      </Text>
      <Button title="Restart Stripe setup" onPress={() => restart.mutate()} />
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
