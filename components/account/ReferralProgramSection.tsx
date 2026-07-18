import { Share, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, LoadingScreen } from '@/components/ui';
import { colors } from '@/lib/constants/colors';
import { formatUsdFromCents } from '@/lib/format';
import { getReferralDashboard, trackReferralShare } from '@/lib/api/referrals';

export function ReferralProgramSection() {
  const queryClient = useQueryClient();
  const referralQuery = useQuery({
    queryKey: ['referrals', 'dashboard'],
    queryFn: getReferralDashboard,
  });
  const shareMutation = useMutation({
    mutationFn: trackReferralShare,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['referrals', 'dashboard'] }),
  });

  const referral = referralQuery.data?.referral;
  const handleShare = async () => {
    if (!referral) return;

    try {
      const result = await Share.share({
        title: 'Sweep',
        message: `I use Sweep for home cleaning - use my link and we both get $25 off.\n${referral.link}`,
        url: referral.link,
      });
      if (result.action === Share.sharedAction) {
        shareMutation.mutate();
      }
    } catch {
      // The native share sheet can be dismissed or unavailable.
    }
  };

  return (
    <View>
      <Text style={styles.title}>Refer a friend</Text>
      <Text style={styles.description}>
        Share Sweep with a friend. They get $25 off their first booking, and you earn $25 after their first completed clean.
      </Text>
      {referralQuery.isLoading ? (
        <LoadingScreen />
      ) : referral ? (
        <Card style={styles.card}>
          <View style={styles.statsRow}>
            <Stat label="Invites" value={String(referral.shareCount)} />
            <Stat label="Signups" value={String(referral.signups)} />
            <Stat label="Earned" value={formatUsdFromCents(referral.creditsEarnedCents)} />
            <Stat label="Available" value={formatUsdFromCents(referral.availableCreditCents)} />
          </View>
          <Text style={styles.linkLabel}>Your referral link</Text>
          <Text style={styles.link} selectable>{referral.link}</Text>
          <Text style={styles.code}>Referral code: {referral.code}</Text>
          <Button
            title={shareMutation.isPending ? 'Sharing...' : 'Share referral link'}
            onPress={() => void handleShare()}
            loading={shareMutation.isPending}
          />
          <Text style={styles.finePrint}>
            Credits expire after 6 months and referral rewards cap at $250 per year.
          </Text>
          {referral.activeCredits.map((credit) => (
            <View key={credit.id} style={styles.creditRow}>
              <View style={styles.creditCopy}>
                <Text style={styles.creditTitle}>{credit.description || 'Referral credit'}</Text>
                <Text style={styles.creditExpiry}>
                  {credit.expiresAt
                    ? `Expires ${new Date(credit.expiresAt).toLocaleDateString()}`
                    : 'No expiration'}
                </Text>
              </View>
              <Text style={styles.creditAmount}>{formatUsdFromCents(credit.remainingAmountCents)}</Text>
            </View>
          ))}
        </Card>
      ) : (
        <Text style={styles.error}>Referral details are unavailable. Pull to refresh and try again.</Text>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '700', color: colors.foreground },
  description: { fontSize: 14, color: colors.muted, lineHeight: 20, marginTop: 4, marginBottom: 12 },
  card: { gap: 14 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { width: '48%', backgroundColor: colors.background, borderRadius: 10, padding: 12 },
  statLabel: { fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  statValue: { fontSize: 19, fontWeight: '700', color: colors.foreground, marginTop: 4 },
  linkLabel: { fontSize: 13, fontWeight: '600', color: colors.foreground },
  link: { fontSize: 13, color: colors.forest700, backgroundColor: colors.background, padding: 10, borderRadius: 8 },
  code: { fontSize: 13, color: colors.muted },
  finePrint: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  creditRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  creditCopy: { flex: 1 },
  creditTitle: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  creditExpiry: { fontSize: 12, color: colors.muted, marginTop: 2 },
  creditAmount: { fontSize: 14, fontWeight: '700', color: colors.foreground },
  error: { fontSize: 14, color: colors.error },
});
