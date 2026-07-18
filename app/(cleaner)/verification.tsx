import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, LoadingScreen, StatusBadge } from '@/components/ui';
import { getCleanerProfile, submitCleanerBackgroundCheck, submitCleanerInsurance } from '@/lib/api/cleaners';
import { isValidBackgroundCheckDateOfBirth } from '@/lib/cleaner/onboarding';
import { colors } from '@/lib/constants/colors';
import { uploadImage } from '@/lib/api/uploads';
import { getCleanerInsuranceForm } from '@/lib/cleaner/insurance';

export default function CleanerVerificationScreen() {
  const queryClient = useQueryClient();
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [hasOwnInsurance, setHasOwnInsurance] = useState(false);
  const [providerName, setProviderName] = useState('');
  const [policyLast4, setPolicyLast4] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const insuranceHydrated = useRef(false);
  const profileQuery = useQuery({ queryKey: ['cleaner-profile'], queryFn: getCleanerProfile });

  useEffect(() => {
    if (insuranceHydrated.current || !profileQuery.data) return;
    const form = getCleanerInsuranceForm(profileQuery.data.cleaner.insurance);
    setHasOwnInsurance(form.hasOwnInsurance);
    setProviderName(form.providerName);
    setPolicyLast4(form.policyLast4);
    setProofUrl(form.proofUrl);
    insuranceHydrated.current = true;
  }, [profileQuery.data]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] });
  const backgroundMutation = useMutation({
    mutationFn: () => submitCleanerBackgroundCheck({ consent: true, dateOfBirth }),
    onSuccess: async () => { await refresh(); Alert.alert('Submitted', 'Your background check is ready for Sweep review.'); },
    onError: (error: Error) => Alert.alert('Could not submit', error.message),
  });
  const insuranceMutation = useMutation({
    mutationFn: () => submitCleanerInsurance({
      hasOwnInsurance,
      providerName: hasOwnInsurance ? providerName.trim() : undefined,
      policyNumberLast4: hasOwnInsurance && policyLast4 ? policyLast4 : undefined,
      proofUrl: hasOwnInsurance ? proofUrl.trim() : undefined,
    }),
    onSuccess: async () => { await refresh(); Alert.alert('Submitted', 'Your insurance selection has been saved.'); },
    onError: (error: Error) => Alert.alert('Could not submit', error.message),
  });

  const chooseProof = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access needed', 'Allow photo access to add your insurance proof.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;
    setUploadingProof(true);
    try {
      setProofUrl(await uploadImage(asset, 'profile'));
    } catch (error) {
      Alert.alert('Proof upload failed', error instanceof Error ? error.message : 'Could not upload the selected proof.');
    } finally {
      setUploadingProof(false);
    }
  };

  if (profileQuery.isLoading) return <LoadingScreen />;
  const profile = profileQuery.data?.cleaner;
  const canSubmitInsurance = !hasOwnInsurance || (providerName.trim().length > 0 && proofUrl.trim().length > 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <View style={styles.headingRow}><Text style={styles.title}>Background check</Text><StatusBadge status={profile?.backgroundCheck?.status ?? 'not_started'} /></View>
        <Text style={styles.description}>Required before customers can find and book you.</Text>
        <Text style={styles.label}>Date of birth</Text>
        <TextInput style={styles.input} value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        <Button title="Consent and submit" onPress={() => backgroundMutation.mutate()} disabled={!isValidBackgroundCheckDateOfBirth(dateOfBirth) || backgroundMutation.isPending} loading={backgroundMutation.isPending} />
      </Card>

      <Card style={styles.card}>
        <View style={styles.headingRow}><Text style={styles.title}>Insurance</Text><StatusBadge status={profile?.insurance?.status ?? 'not_started'} /></View>
        <Text style={styles.description}>Use Sweep coverage or submit proof of your own policy.</Text>
        <View style={styles.switchRow}><Text style={styles.label}>I have my own policy</Text><Switch value={hasOwnInsurance} onValueChange={setHasOwnInsurance} /></View>
        {hasOwnInsurance ? <><TextInput style={styles.input} value={providerName} onChangeText={setProviderName} placeholder="Insurance provider" /><TextInput style={styles.input} value={policyLast4} onChangeText={(value) => setPolicyLast4(value.replace(/\D/g, '').slice(0, 4))} placeholder="Policy number last 4" keyboardType="number-pad" /><Text style={styles.description}>{proofUrl ? 'Insurance proof uploaded.' : 'Choose a photo of your insurance card or policy proof.'}</Text><Button title={uploadingProof ? 'Uploading proof...' : proofUrl ? 'Replace proof' : 'Choose proof photo'} variant="secondary" onPress={() => void chooseProof()} loading={uploadingProof} disabled={uploadingProof} /></> : null}
        <Button title={hasOwnInsurance ? 'Submit insurance' : 'Use Sweep coverage'} onPress={() => insuranceMutation.mutate()} disabled={!canSubmitInsurance || insuranceMutation.isPending || uploadingProof} loading={insuranceMutation.isPending} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  card: { gap: 12 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 19, fontWeight: '700', color: colors.foreground },
  description: { fontSize: 14, lineHeight: 20, color: colors.muted },
  label: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 15, color: colors.foreground, backgroundColor: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
