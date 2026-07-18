import { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, EmptyState, LoadingScreen, SegmentedControl, StatusBadge } from '@/components/ui';
import { getAdminPayouts, retryPayout, type AdminPayout } from '@/lib/api/admin';
import { getAdminPayoutSummary } from '@/lib/admin/operations';
import { colors } from '@/lib/constants/colors';
import { formatUsdFromCents } from '@/lib/format';

const filters = [
  { label: 'Failed', value: 'failed' },
  { label: 'Pending', value: 'pending' },
  { label: 'Paid', value: 'succeeded' },
  { label: 'All', value: 'all' },
];

function PayoutCard({ payout, onRetry, retrying }: { payout: AdminPayout; onRetry: () => void; retrying: boolean }) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.name}>{payout.cleanerName}</Text>
          <Text style={styles.meta}>Booking {payout.bookingId?.slice(0, 8) ?? 'manual'}</Text>
        </View>
        <StatusBadge status={payout.status} />
      </View>
      <Text style={styles.amount}>{formatUsdFromCents(payout.amount)}</Text>
      {payout.failureReason ? <Text style={styles.failure}>{payout.failureReason}</Text> : null}
      <Text style={styles.meta}>Retries: {payout.retryCount} · {new Date(payout.createdAt).toLocaleString()}</Text>
      {payout.status === 'failed' ? (
        <Button title="Retry payout" onPress={onRetry} loading={retrying} />
      ) : null}
    </Card>
  );
}

export default function AdminPayoutsScreen() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('failed');
  const query = useQuery({
    queryKey: ['admin', 'payouts', status],
    queryFn: () => getAdminPayouts({ status: status === 'all' ? undefined : status }),
  });
  const retryMutation = useMutation({
    mutationFn: retryPayout,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] });
      Alert.alert('Payout retried', 'The latest Stripe transfer status is now displayed.');
    },
    onError: () => Alert.alert('Retry failed', 'The payout was not changed. Review the failure and try again.'),
  });

  if (query.isLoading) return <LoadingScreen />;
  const payouts = query.data ?? [];
  const summary = getAdminPayoutSummary(payouts);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={payouts}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.forest700} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Payout reconciliation</Text>
          <View style={styles.summaryRow}>
            <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Paid</Text><Text style={styles.summaryValue}>{formatUsdFromCents(summary.succeededCents)}</Text></Card>
            <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Failed</Text><Text style={[styles.summaryValue, styles.failure]}>{formatUsdFromCents(summary.failedCents)}</Text></Card>
            <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Pending</Text><Text style={styles.summaryValue}>{formatUsdFromCents(summary.pendingCents)}</Text></Card>
          </View>
          <SegmentedControl segments={filters} selected={status} onSelect={setStatus} />
        </View>
      }
      renderItem={({ item }) => (
        <PayoutCard
          payout={item}
          retrying={retryMutation.isPending && retryMutation.variables === item.id}
          onRetry={() => Alert.alert('Retry payout?', `Retry ${formatUsdFromCents(item.amount)} for ${item.cleanerName}?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Retry', onPress: () => retryMutation.mutate(item.id) },
          ])}
        />
      )}
      ListEmptyComponent={<EmptyState title="No payouts found" subtitle="No payouts match this status filter." />}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  header: { gap: 14, marginBottom: 14 },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryCard: { flex: 1, padding: 10 },
  summaryLabel: { fontSize: 11, color: colors.muted },
  summaryValue: { marginTop: 3, fontSize: 15, fontWeight: '700', color: colors.foreground },
  card: { gap: 10, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  flex: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  amount: { fontSize: 22, fontWeight: '700', color: colors.forest700 },
  failure: { color: colors.error },
});
