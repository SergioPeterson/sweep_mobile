import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Card, EmptyState, LoadingScreen } from '@/components/ui';
import { getBonusLeaderboard, getCurrentBonusPeriod, type BonusLeaderboardEntry } from '@/lib/api/bonuses';
import { formatBonusPeriod } from '@/lib/bonus/presentation';
import { colors } from '@/lib/constants/colors';
import { formatUsdFromCents } from '@/lib/format';

export default function CustomerBonusesScreen() {
  const periodQuery = useQuery({ queryKey: ['bonuses', 'current-period'], queryFn: getCurrentBonusPeriod });
  const leaderboardQuery = useQuery({ queryKey: ['bonuses', 'leaderboard'], queryFn: getBonusLeaderboard });

  if (periodQuery.isLoading || leaderboardQuery.isLoading) return <LoadingScreen />;

  const leaderboard = leaderboardQuery.data;
  const period = periodQuery.data ?? leaderboard?.period;
  const rows = leaderboard?.leaderboard ?? [];
  const topPercent = Math.round((leaderboard?.topPercent ?? 0.2) * 100);

  const header = period ? (
    <View style={styles.header}>
      <Text style={styles.title}>Cleaner Bonus Pool</Text>
      <Text style={styles.description}>
        Sweep puts 1.5% of every booking into a monthly pool for the top {topPercent}% of cleaners based on quality and reliability.
      </Text>
      <Card style={styles.periodCard}>
        <Text style={styles.period}>{formatBonusPeriod(period)}</Text>
        <View style={styles.periodStats}>
          <Metric label="Bonus pool" value={formatUsdFromCents(period.poolAmountCents)} />
          <Metric label="GMV" value={formatUsdFromCents(period.gmvCents)} />
          <Metric label="Status" value={period.status} />
          <Metric label="Eligibility" value={`Top ${topPercent}%`} />
        </View>
      </Card>
      <Card>
        <Text style={styles.formulaTitle}>Score formula</Text>
        <Text style={styles.formula}>
          (Rating x 50) + (Repeat% x 30) + (Completed hours x 0.2) - (Cancellations x 20)
        </Text>
      </Card>
      <Text style={styles.sectionTitle}>Top Cleaners</Text>
    </View>
  ) : null;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={rows}
      keyExtractor={(item) => item.cleanerId}
      ListHeaderComponent={header}
      renderItem={({ item }) => <LeaderboardRow entry={item} />}
      ListEmptyComponent={<EmptyState title="No leaderboard entries yet" subtitle="Bonus rankings will appear after completed bookings." />}
      refreshControl={
        <RefreshControl
          refreshing={periodQuery.isFetching || leaderboardQuery.isFetching}
          onRefresh={() => { void periodQuery.refetch(); void leaderboardQuery.refetch(); }}
          tintColor={colors.forest700}
        />
      }
    />
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

function LeaderboardRow({ entry }: { entry: BonusLeaderboardEntry }) {
  return (
    <Card style={styles.row}>
      <Text style={styles.rank}>#{entry.rank}</Text>
      <View style={styles.rowCopy}>
        <Text style={styles.cleaner}>{entry.cleanerName}</Text>
        <Text style={styles.details}>Score {entry.score.toFixed(1)} · ★ {entry.rating.toFixed(1)} · {Math.round(entry.repeatBookingRate * 100)}% repeat</Text>
        <Text style={styles.details}>{entry.completedHours}h completed · {entry.cancellations} cancellations</Text>
      </View>
      <Text style={styles.bonus}>{entry.estimatedBonusCents == null ? '—' : formatUsdFromCents(entry.estimatedBonusCents)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 10 },
  header: { gap: 12, marginBottom: 6 },
  title: { fontSize: 26, fontWeight: '700', color: colors.foreground },
  description: { fontSize: 14, color: colors.muted, lineHeight: 21 },
  periodCard: { gap: 12 },
  period: { fontSize: 19, fontWeight: '700', color: colors.foreground },
  periodStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metric: { width: '46%' },
  metricLabel: { fontSize: 12, color: colors.muted },
  metricValue: { fontSize: 15, fontWeight: '600', color: colors.foreground, marginTop: 2, textTransform: 'capitalize' },
  formulaTitle: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  formula: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 5 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.foreground, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  rank: { width: 30, fontSize: 14, fontWeight: '700', color: colors.muted },
  rowCopy: { flex: 1 },
  cleaner: { fontSize: 15, fontWeight: '700', color: colors.foreground },
  details: { fontSize: 11, color: colors.muted, marginTop: 3 },
  bonus: { fontSize: 14, fontWeight: '700', color: colors.forest700 },
});
