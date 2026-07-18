import { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, EmptyState, LoadingScreen, SegmentedControl, StatusBadge } from '@/components/ui';
import { getAdminReviewReports, resolveAdminReviewReport, type AdminReviewReport, type ReviewReportStatus } from '@/lib/api/admin';
import { colors } from '@/lib/constants/colors';

const filters = [
  { label: 'Pending', value: 'pending' },
  { label: 'Hidden', value: 'hidden' },
  { label: 'Dismissed', value: 'dismissed' },
];

function ReportCard({ report, onResolve, resolving }: { report: AdminReviewReport; onResolve: (resolution: 'hide' | 'dismiss') => void; resolving: boolean }) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.date}>{new Date(report.createdAt).toLocaleString()}</Text>
        <StatusBadge status={report.status} />
      </View>
      <Text style={styles.reason}>Reported reason: {report.reason}</Text>
      <View style={styles.reviewBox}>
        <Text style={styles.stars}>{'★'.repeat(report.review.rating)}</Text>
        <Text style={styles.reviewText}>{report.review.text || 'No written review provided.'}</Text>
        <Text style={styles.meta}>Customer: {report.review.customerName} · Cleaner: {report.review.cleanerName}</Text>
      </View>
      {report.status === 'pending' ? (
        <View style={styles.actions}>
          <Button title="Dismiss" variant="secondary" onPress={() => onResolve('dismiss')} disabled={resolving} style={styles.action} />
          <Button title="Hide review" onPress={() => onResolve('hide')} loading={resolving} style={styles.action} />
        </View>
      ) : null}
    </Card>
  );
}

export default function AdminReviewReportsScreen() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ReviewReportStatus>('pending');
  const query = useQuery({ queryKey: ['admin', 'review-reports', status], queryFn: () => getAdminReviewReports({ status }) });
  const mutation = useMutation({
    mutationFn: ({ reportId, resolution }: { reportId: string; resolution: 'hide' | 'dismiss' }) => resolveAdminReviewReport(reportId, resolution),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'review-reports'] }),
    onError: () => Alert.alert('Moderation failed', 'The review report was not changed.'),
  });

  if (query.isLoading) return <LoadingScreen />;
  const reports = query.data ?? [];
  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={reports}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.forest700} />}
      ListHeaderComponent={<View style={styles.header}><Text style={styles.title}>Review reports</Text><Text style={styles.subtitle}>Hide policy-violating feedback or dismiss invalid reports.</Text><SegmentedControl segments={filters} selected={status} onSelect={(value) => setStatus(value as ReviewReportStatus)} /></View>}
      renderItem={({ item }) => <ReportCard report={item} resolving={mutation.isPending && mutation.variables?.reportId === item.id} onResolve={(resolution) => Alert.alert(resolution === 'hide' ? 'Hide review?' : 'Dismiss report?', resolution === 'hide' ? 'The review will no longer be public.' : 'The review will remain visible.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Confirm', style: resolution === 'hide' ? 'destructive' : 'default', onPress: () => mutation.mutate({ reportId: item.id, resolution }) }])} />}
      ListEmptyComponent={<EmptyState title="No review reports found" subtitle="No reports match this moderation status." />}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  header: { gap: 10, marginBottom: 14 },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.slate600 },
  card: { gap: 10, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  date: { color: colors.muted, fontSize: 12 },
  reason: { color: colors.foreground, fontWeight: '600' },
  reviewBox: { borderRadius: 10, backgroundColor: colors.slate100, padding: 12, gap: 6 },
  stars: { color: colors.amber500, fontSize: 18 },
  reviewText: { color: colors.foreground, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
});
