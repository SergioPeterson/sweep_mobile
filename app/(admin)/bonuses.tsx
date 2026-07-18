import { useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, EmptyState, LoadingScreen, StatusBadge } from '@/components/ui';
import { calculateBonusPeriod, distributeBonusPeriod, getAdminBonusPeriods, type AdminBonusPeriod } from '@/lib/api/bonuses';
import { formatBonusPeriod, getBonusDistributionConfirmation, getPreviousBonusMonth } from '@/lib/admin/operations';
import { colors } from '@/lib/constants/colors';
import { formatUsdFromCents } from '@/lib/format';

function PeriodCard({ period, onDistribute, distributing }: { period: AdminBonusPeriod; onDistribute: () => void; distributing: boolean }) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.period}>{formatBonusPeriod(period)}</Text>
        <StatusBadge status={period.status} />
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.label}>GMV</Text><Text style={styles.value}>{formatUsdFromCents(period.gmvCents)}</Text></View>
        <View style={styles.stat}><Text style={styles.label}>Pool (1.5%)</Text><Text style={styles.value}>{formatUsdFromCents(period.poolAmountCents)}</Text></View>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.label}>Awards</Text><Text style={styles.value}>{period.awardCount}</Text></View>
        <View style={styles.stat}><Text style={styles.label}>Distributed</Text><Text style={styles.value}>{formatUsdFromCents(period.totalDistributedCents)}</Text></View>
      </View>
      {period.status === 'pending' ? <Button title="Distribute bonuses" onPress={onDistribute} loading={distributing} /> : null}
    </Card>
  );
}

export default function AdminBonusesScreen() {
  const queryClient = useQueryClient();
  const previous = useMemo(() => getPreviousBonusMonth(new Date()), []);
  const [year, setYear] = useState(String(previous.year));
  const [month, setMonth] = useState(String(previous.month));
  const query = useQuery({ queryKey: ['admin', 'bonuses', 'periods'], queryFn: getAdminBonusPeriods });
  const calculateMutation = useMutation({
    mutationFn: () => calculateBonusPeriod(Number(year), Number(month)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'bonuses'] });
      Alert.alert('Bonus period calculated', 'Scores and awards are ready for review.');
    },
    onError: () => Alert.alert('Calculation failed', 'The period was not changed.'),
  });
  const distributeMutation = useMutation({
    mutationFn: distributeBonusPeriod,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'bonuses'] });
      Alert.alert('Distribution complete', `${result.succeeded} succeeded and ${result.failed} failed out of ${result.total} transfers.`);
    },
    onError: () => Alert.alert('Distribution failed', 'No successful result was returned. Review the period before retrying.'),
  });
  const validPeriod = Number.isInteger(Number(year)) && Number(year) >= 2020 && Number.isInteger(Number(month)) && Number(month) >= 1 && Number(month) <= 12;

  if (query.isLoading) return <LoadingScreen />;
  const periods = query.data ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} tintColor={colors.forest700} />}>
      <Text style={styles.title}>Bonus pool</Text>
      <Card style={styles.card}>
        <Text style={styles.period}>Calculate bonus period</Text>
        <Text style={styles.description}>Calculations are idempotent. Review the resulting awards before distributing Stripe transfers.</Text>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}><Text style={styles.label}>Year</Text><TextInput value={year} onChangeText={setYear} keyboardType="number-pad" style={styles.input} /></View>
          <View style={styles.inputGroup}><Text style={styles.label}>Month (1-12)</Text><TextInput value={month} onChangeText={setMonth} keyboardType="number-pad" style={styles.input} /></View>
        </View>
        <Button title="Calculate" onPress={() => calculateMutation.mutate()} loading={calculateMutation.isPending} disabled={!validPeriod} />
      </Card>
      {periods.map((period) => (
        <PeriodCard
          key={period.id}
          period={period}
          distributing={distributeMutation.isPending && distributeMutation.variables === period.id}
          onDistribute={() => Alert.alert('Confirm bonus transfers', getBonusDistributionConfirmation(period), [{ text: 'Cancel', style: 'cancel' }, { text: 'Distribute', style: 'destructive', onPress: () => distributeMutation.mutate(period.id) }])}
        />
      ))}
      {periods.length === 0 ? <EmptyState title="No bonus periods" subtitle="Calculate a completed month to create its award period." /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.foreground, marginBottom: 4 },
  card: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  period: { fontSize: 17, fontWeight: '700', color: colors.foreground },
  description: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1 },
  label: { fontSize: 12, color: colors.muted },
  value: { marginTop: 3, fontSize: 16, fontWeight: '700', color: colors.foreground },
  inputRow: { flexDirection: 'row', gap: 12 },
  inputGroup: { flex: 1, gap: 5 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: colors.foreground, backgroundColor: colors.white },
});
