import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getAdminBookingHistory } from '@/lib/api/admin';
import { describeTransitionMetadata, formatBookingStatus } from '@/lib/admin/bookingHistory';
import { colors } from '@/lib/constants/colors';
import { Button, Card, LoadingScreen } from '@/components/ui';

export default function AdminBookingHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const historyQuery = useQuery({
    queryKey: ['admin', 'booking-history', id],
    queryFn: () => getAdminBookingHistory(id),
    enabled: Boolean(id),
  });

  if (historyQuery.isLoading) return <LoadingScreen />;

  if (historyQuery.isError) {
    return <View style={styles.centered}><Text style={styles.errorTitle}>History unavailable</Text><Text style={styles.body}>This booking history could not be loaded.</Text><Button title="Back" variant="secondary" onPress={() => router.back()} /></View>;
  }

  const transitions = historyQuery.data ?? [];
  return (
    <>
      <Stack.Screen options={{ title: 'Booking history' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Card style={styles.hero}>
          <Text style={styles.kicker}>Booking audit trail</Text>
          <Text style={styles.title}>#{id.slice(0, 8)}</Text>
          <Text style={styles.body}>Chronological state changes recorded by the backend. This timeline is read-only.</Text>
        </Card>
        {transitions.length ? transitions.map((transition, index) => {
          const metadata = describeTransitionMetadata(transition.metadata);
          return (
            <View key={transition.id} style={styles.timelineRow}>
              <View style={styles.rail}><View style={styles.dot} />{index < transitions.length - 1 ? <View style={styles.line} /> : null}</View>
              <Card style={styles.eventCard}>
                <Text style={styles.eventTitle}>{formatBookingStatus(transition.fromStatus)} → {formatBookingStatus(transition.toStatus)}</Text>
                <Text style={styles.reason}>{transition.reason}</Text>
                <Text style={styles.meta}>By {transition.actor} · {new Date(transition.createdAt).toLocaleString()}</Text>
                {metadata ? <Text style={styles.metadata}>{metadata}</Text> : null}
              </Card>
            </View>
          );
        }) : <Card><Text style={styles.emptyTitle}>No transitions recorded</Text><Text style={styles.body}>The booking exists, but no state-transition events have been written yet.</Text></Card>}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  centered: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.background },
  hero: { gap: 5 },
  kicker: { color: colors.forest700, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  title: { color: colors.foreground, fontSize: 21, fontWeight: '700' },
  body: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  errorTitle: { color: colors.foreground, fontSize: 20, fontWeight: '700' },
  timelineRow: { flexDirection: 'row', alignItems: 'stretch' },
  rail: { width: 24, alignItems: 'center' },
  dot: { width: 11, height: 11, borderRadius: 999, backgroundColor: colors.forest700, marginTop: 18 },
  line: { width: 2, flex: 1, backgroundColor: colors.forest200, marginVertical: 3 },
  eventCard: { flex: 1, gap: 6, marginBottom: 4 },
  eventTitle: { color: colors.foreground, fontSize: 15, fontWeight: '700' },
  reason: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  meta: { color: colors.slate500, fontSize: 11, lineHeight: 17 },
  metadata: { color: colors.slate600, backgroundColor: colors.slate100, borderRadius: 8, padding: 8, fontSize: 11, lineHeight: 17 },
  emptyTitle: { color: colors.foreground, fontSize: 16, fontWeight: '700', marginBottom: 5 },
});
