import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Linking,
  Switch,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useCallback } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { colors } from '@/lib/constants/colors';
import { Avatar, Button, Card, LoadingScreen, StickyBottomBar } from '@/components/ui';
import { unregisterDevicePush } from '@/components/notifications/DevicePushBridge';
import { ProfilePhotoUploader } from '@/components/account/ProfilePhotoUploader';
import {
  getCleanerProfile,
  saveCleanerProfile,
  startStripeConnect,
  type CleanerServiceType,
} from '@/lib/api/cleaners';
import {
  CLEANER_SERVICE_OPTIONS,
  isValidSfZip,
  toCleanerProfilePayload,
  isValidHomeSizePrice,
} from '@/lib/cleaner/onboarding';
import { useStripeConnectReturn } from '@/hooks/useStripeConnectReturn';

const MIN_RATE = 25;
const MAX_RATE = 150;
const RATE_INCREMENT = 5;
const MIN_HOURS_OPTIONS = [2, 3, 4, 5, 6];

const SERVICE_ICONS: Record<string, string> = {
  standard: '\u{1F9F9}',
  deep_clean: '\u{2728}',
  move_in_out: '\u{1F4E6}',
  inside_fridge: '\u{2744}\uFE0F',
  inside_oven: '\u{1F525}',
  inside_cabinets: '\u{1F6AA}',
  laundry: '\u{1F455}',
  windows: '\u{1FA9F}',
};

export default function CleanerProfileScreen() {
  const { signOut } = useAuth();
  const queryClient = useQueryClient();

  const [bio, setBio] = useState('');
  const [rateDollars, setRateDollars] = useState(45);
  const [selectedServices, setSelectedServices] = useState<CleanerServiceType[]>([]);
  const [minHours, setMinHours] = useState(3);
  const [zip, setZip] = useState('');
  const [petFriendly, setPetFriendly] = useState(false);
  const [petPreferenceNotes, setPetPreferenceNotes] = useState('');
  const [bringsOwnSupplies, setBringsOwnSupplies] = useState(false);
  const [suppliesSurcharge, setSuppliesSurcharge] = useState('0');
  const [suppliesDescription, setSuppliesDescription] = useState('');
  const [homeSizePrices, setHomeSizePrices] = useState<Array<{
    bedrooms: string;
    bathrooms: string;
    flatPrice: string;
  }>>([]);
  const [awaitingStripe, setAwaitingStripe] = useState(false);
  const [dirty, setDirty] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['cleaner-profile'],
    queryFn: getCleanerProfile,
  });

  const saveMutation = useMutation({
    mutationFn: saveCleanerProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] });
      setDirty(false);
      Alert.alert('Saved', 'Profile updated.');
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not save profile.');
    },
  });

  const stripeMutation = useMutation({
    mutationFn: startStripeConnect,
    onSuccess: async ({ url }) => {
      setAwaitingStripe(true);
      await Linking.openURL(url);
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not start Stripe setup.');
    },
  });

  const handleStripeConnected = useCallback(() => {
    setAwaitingStripe(false);
    void queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] });
    Alert.alert('Stripe connected', 'Your payout account is ready.');
  }, [queryClient]);
  const handleStripeCheckError = useCallback((error: unknown) => {
    Alert.alert(
      'Could not verify Stripe setup',
      error instanceof Error ? error.message : 'Check your connection and try again.',
    );
  }, []);
  useStripeConnectReturn({
    enabled: awaitingStripe,
    onConnected: handleStripeConnected,
    onError: handleStripeCheckError,
  });

  // Load profile data into form
  useEffect(() => {
    if (!profileQuery.data) return;
    const p = profileQuery.data.cleaner;
    setBio(p.bio);
    setRateDollars(p.baseRate > 0 ? p.baseRate : 45);
    setSelectedServices(p.services.map((s) => s.type as CleanerServiceType));
    setMinHours(p.minHours > 0 ? p.minHours : 3);
    setZip(p.locationZip || '');
    setPetFriendly(p.petFriendly ?? false);
    setPetPreferenceNotes(p.petPreferenceNotes ?? '');
    setBringsOwnSupplies(p.supplies?.bringsOwnSupplies ?? false);
    setSuppliesSurcharge(String(p.supplies?.surcharge ?? 0));
    setSuppliesDescription(p.supplies?.description ?? '');
    setHomeSizePrices((p.homeSizePrices ?? []).map((price) => ({
      bedrooms: String(price.bedrooms),
      bathrooms: String(price.bathrooms),
      flatPrice: String(price.flatPrice),
    })));
  }, [profileQuery.data]);

  const markDirty = () => { if (!dirty) setDirty(true); };

  const incrementRate = () => {
    setRateDollars((prev) => Math.min(prev + RATE_INCREMENT, MAX_RATE));
    markDirty();
  };

  const decrementRate = () => {
    setRateDollars((prev) => Math.max(prev - RATE_INCREMENT, MIN_RATE));
    markDirty();
  };

  const toggleService = (service: CleanerServiceType) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service],
    );
    markDirty();
  };

  const handleSave = () => {
    if (bio.length < 10) {
      Alert.alert('Error', 'Bio must be at least 10 characters.');
      return;
    }
    if (!isValidSfZip(zip)) {
      Alert.alert('Error', 'Enter a valid San Francisco zip code.');
      return;
    }
    if (selectedServices.length === 0) {
      Alert.alert('Error', 'Select at least one service.');
      return;
    }

    const parsedHomeSizePrices = homeSizePrices
      .filter((price) => price.bedrooms || price.bathrooms || price.flatPrice)
      .map((price) => ({
        bedrooms: Number(price.bedrooms),
        bathrooms: Number(price.bathrooms),
        flatPriceDollars: Number(price.flatPrice),
      }));
    if (parsedHomeSizePrices.some((price) => !isValidHomeSizePrice(price))) {
      Alert.alert('Invalid flat price', 'Bedrooms must be 0-6, bathrooms 1-5, and price must be greater than $0.');
      return;
    }

    const payload = toCleanerProfilePayload({
      bio,
      baseRateDollars: rateDollars,
      minHours,
      serviceRadiusMiles: 10,
      locationZip: zip,
      locationLat: 37.7749,
      locationLng: -122.4194,
      services: selectedServices,
      petFriendly,
      petPreferenceNotes,
      bringsOwnSupplies,
      suppliesSurchargeDollars: Number(suppliesSurcharge) || 0,
      suppliesDescription,
      homeSizePrices: parsedHomeSizePrices,
    });

    saveMutation.mutate(payload);
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await unregisterDevicePush().catch(() => undefined);
          await signOut();
        },
      },
    ]);
  };

  if (profileQuery.isLoading) {
    return <LoadingScreen />;
  }

  const profile = profileQuery.data?.cleaner;
  const stripeConnected = profile?.stripeOnboardingComplete ?? false;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar section */}
        <View style={styles.avatarSection}>
          <Avatar
            name={profile ? `${profile.firstName} ${profile.lastName}` : '?'}
            imageUrl={profile?.photoUrl}
            size={80}
          />
          <Text style={styles.name}>
            {profile ? `${profile.firstName} ${profile.lastName}` : ''}
          </Text>
          <ProfilePhotoUploader />
          {profile && profile.rating > 0 && (
            <Text style={styles.ratingText}>
              {profile.rating.toFixed(1)} {'\u2605'} ({profile.reviewCount})
            </Text>
          )}
        </View>

        {/* Bio */}
        <Text style={styles.sectionLabel}>About</Text>
        <TextInput
          style={styles.bioInput}
          value={bio}
          onChangeText={(v) => { setBio(v); markDirty(); }}
          multiline
          placeholder="Tell customers about yourself..."
          placeholderTextColor={colors.muted}
          maxLength={500}
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>{bio.length}/500</Text>

        {/* Hourly rate */}
        <Text style={styles.sectionLabel}>Hourly Rate</Text>
        <View style={styles.rateRow}>
          <TouchableOpacity
            style={[styles.rateButton, rateDollars <= MIN_RATE && styles.rateButtonDisabled]}
            onPress={decrementRate}
            disabled={rateDollars <= MIN_RATE}
            activeOpacity={0.7}
          >
            <Text style={styles.rateButtonText}>{'\u2212'}</Text>
          </TouchableOpacity>
          <Text style={styles.rateDisplay}>${rateDollars}/hr</Text>
          <TouchableOpacity
            style={[styles.rateButton, rateDollars >= MAX_RATE && styles.rateButtonDisabled]}
            onPress={incrementRate}
            disabled={rateDollars >= MAX_RATE}
            activeOpacity={0.7}
          >
            <Text style={styles.rateButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Services */}
        <Text style={styles.sectionLabel}>Services</Text>
        <View style={styles.serviceGrid}>
          {CLEANER_SERVICE_OPTIONS.map((option) => {
            const selected = selectedServices.includes(option.value);
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.serviceCard, selected && styles.serviceCardSelected]}
                onPress={() => toggleService(option.value)}
                activeOpacity={0.7}
              >
                <Text style={styles.serviceIcon}>{SERVICE_ICONS[option.value] || '\u2728'}</Text>
                <Text
                  style={[styles.serviceLabel, selected && styles.serviceLabelSelected]}
                  numberOfLines={2}
                >
                  {option.label}
                </Text>
                {selected && <Text style={styles.serviceCheck}>{'\u2713'}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Booking Preferences</Text>
        <Card style={styles.preferenceCard}>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>Pet friendly</Text>
              <Text style={styles.preferenceDescription}>Allow customers with saved pets to find you</Text>
            </View>
            <Switch value={petFriendly} onValueChange={(value) => { setPetFriendly(value); markDirty(); }} />
          </View>
          {petFriendly ? (
            <TextInput style={styles.preferenceInput} value={petPreferenceNotes} onChangeText={(value) => { setPetPreferenceNotes(value); markDirty(); }} placeholder="Pet preferences or limits" />
          ) : null}
          <View style={styles.preferenceDivider} />
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>Bring cleaning supplies</Text>
              <Text style={styles.preferenceDescription}>Add your supply surcharge to booking totals</Text>
            </View>
            <Switch value={bringsOwnSupplies} onValueChange={(value) => { setBringsOwnSupplies(value); markDirty(); }} />
          </View>
          {bringsOwnSupplies ? (
            <>
              <TextInput style={styles.preferenceInput} value={suppliesSurcharge} onChangeText={(value) => { setSuppliesSurcharge(value.replace(/[^0-9.]/g, '')); markDirty(); }} placeholder="Surcharge in dollars" keyboardType="decimal-pad" />
              <TextInput style={styles.preferenceInput} value={suppliesDescription} onChangeText={(value) => { setSuppliesDescription(value); markDirty(); }} placeholder="What you bring" />
            </>
          ) : null}
        </Card>

        <Text style={styles.sectionLabel}>Home Size Flat Prices</Text>
        <Card style={styles.preferenceCard}>
          {homeSizePrices.map((price, index) => (
            <View key={`${index}-${price.bedrooms}-${price.bathrooms}`} style={styles.flatPriceRow}>
              <TextInput style={styles.flatPriceInput} value={price.bedrooms} onChangeText={(value) => { setHomeSizePrices((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, bedrooms: value.replace(/\D/g, '') } : row)); markDirty(); }} placeholder="Beds" keyboardType="number-pad" />
              <TextInput style={styles.flatPriceInput} value={price.bathrooms} onChangeText={(value) => { setHomeSizePrices((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, bathrooms: value.replace(/\D/g, '') } : row)); markDirty(); }} placeholder="Baths" keyboardType="number-pad" />
              <TextInput style={styles.flatPriceInput} value={price.flatPrice} onChangeText={(value) => { setHomeSizePrices((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, flatPrice: value.replace(/[^0-9.]/g, '') } : row)); markDirty(); }} placeholder="$ Price" keyboardType="decimal-pad" />
              <TouchableOpacity onPress={() => { setHomeSizePrices((rows) => rows.filter((_, rowIndex) => rowIndex !== index)); markDirty(); }}><Text style={styles.removePrice}>Remove</Text></TouchableOpacity>
            </View>
          ))}
          <Button title="Add flat price" variant="secondary" size="sm" onPress={() => { setHomeSizePrices((rows) => [...rows, { bedrooms: '', bathrooms: '', flatPrice: '' }]); markDirty(); }} />
        </Card>

        {/* Min hours */}
        <Text style={styles.sectionLabel}>Minimum Hours</Text>
        <View style={styles.hoursRow}>
          {MIN_HOURS_OPTIONS.map((h) => (
            <TouchableOpacity
              key={h}
              style={[styles.hoursPill, minHours === h && styles.hoursPillSelected]}
              onPress={() => { setMinHours(h); markDirty(); }}
              activeOpacity={0.7}
            >
              <Text style={[styles.hoursPillText, minHours === h && styles.hoursPillTextSelected]}>
                {h}h
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Zip code */}
        <Text style={styles.sectionLabel}>Service Area (Zip)</Text>
        <TextInput
          style={styles.zipInput}
          value={zip}
          onChangeText={(v) => { setZip(v); markDirty(); }}
          keyboardType="number-pad"
          placeholder="94102"
          placeholderTextColor={colors.muted}
          maxLength={5}
        />
        {zip.length === 5 && !isValidSfZip(zip) && (
          <Text style={styles.errorText}>Must be a San Francisco zip code</Text>
        )}

        {/* Stripe Connect */}
        <Card style={styles.stripeCard}>
          <View style={styles.stripeHeader}>
            <Text style={styles.sectionLabel}>Payout Account</Text>
            <View style={[styles.stripeDot, stripeConnected ? styles.stripeDotGreen : styles.stripeDotRed]} />
          </View>
          <Text style={styles.stripeStatus}>
            {stripeConnected ? 'Stripe connected' : 'Not connected'}
          </Text>
          {!stripeConnected && (
            <Button
              title={stripeMutation.isPending ? 'Connecting...' : 'Connect Stripe'}
              onPress={() => stripeMutation.mutate()}
              loading={stripeMutation.isPending}
              disabled={stripeMutation.isPending}
              size="sm"
              style={styles.stripeButton}
            />
          )}
          {stripeConnected && (
            <Button
              title="Reconnect"
              onPress={() => stripeMutation.mutate()}
              variant="ghost"
              size="sm"
            />
          )}
        </Card>

        <Card style={styles.utilityCard}>
          <TouchableOpacity
            style={styles.utilityRow}
            activeOpacity={0.7}
            onPress={() => router.push('/(cleaner)/verification' as never)}
          >
            <View style={styles.utilityCopy}>
              <Text style={styles.utilityLabel}>Background Check & Insurance</Text>
              <Text style={styles.utilitySublabel}>Submit and review trust verification</Text>
            </View>
            <Text style={styles.utilityChevron}>{'>'}</Text>
          </TouchableOpacity>

          <View style={styles.utilityDivider} />

          <TouchableOpacity
            style={styles.utilityRow}
            activeOpacity={0.7}
            onPress={() => router.push('/(cleaner)/notifications' as never)}
          >
            <View style={styles.utilityCopy}>
              <Text style={styles.utilityLabel}>Notifications</Text>
              <Text style={styles.utilitySublabel}>
                Booking updates, reminders, and payout alerts
              </Text>
            </View>
            <Text style={styles.utilityChevron}>{'>'}</Text>
          </TouchableOpacity>

          <View style={styles.utilityDivider} />

          <TouchableOpacity
            style={styles.utilityRow}
            activeOpacity={0.7}
            onPress={() => router.push('/(cleaner)/settings' as never)}
          >
            <View style={styles.utilityCopy}>
              <Text style={styles.utilityLabel}>Notification Settings</Text>
              <Text style={styles.utilitySublabel}>
                Choose push, email, and SMS preferences
              </Text>
            </View>
            <Text style={styles.utilityChevron}>{'>'}</Text>
          </TouchableOpacity>
        </Card>

        {/* Sign out */}
        <Button
          title="Sign out"
          onPress={handleSignOut}
          variant="destructive"
          style={styles.signOutButton}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Sticky save button */}
      {dirty && (
        <StickyBottomBar>
          <Button
            title={saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            onPress={handleSave}
            loading={saveMutation.isPending}
            disabled={saveMutation.isPending}
            size="lg"
          />
        </StickyBottomBar>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },

  // Avatar
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
    marginTop: 10,
  },
  ratingText: {
    fontSize: 14,
    color: colors.amber500,
    fontWeight: '600',
    marginTop: 2,
  },

  // Sections
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 8,
    marginTop: 20,
  },

  // Bio
  bioInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.foreground,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
    alignSelf: 'flex-end',
  },

  // Rate
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingVertical: 8,
  },
  rateButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.forest100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateButtonDisabled: {
    backgroundColor: colors.slate100,
    opacity: 0.5,
  },
  rateButtonText: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.forest700,
  },
  rateDisplay: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.foreground,
    minWidth: 120,
    textAlign: 'center',
  },

  // Services
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  serviceCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    position: 'relative',
  },
  serviceCardSelected: {
    borderColor: colors.forest600,
    backgroundColor: colors.forest50,
  },
  serviceIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  serviceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.foreground,
    textAlign: 'center',
  },
  serviceLabelSelected: {
    color: colors.forest700,
  },
  serviceCheck: {
    position: 'absolute',
    top: 6,
    right: 8,
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest600,
  },

  // Hours
  hoursRow: {
    flexDirection: 'row',
    gap: 10,
  },
  preferenceCard: { gap: 12 },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  preferenceCopy: { flex: 1 },
  preferenceTitle: { fontSize: 15, fontWeight: '600', color: colors.foreground },
  preferenceDescription: { fontSize: 12, color: colors.muted, marginTop: 2 },
  preferenceDivider: { height: 1, backgroundColor: colors.border },
  preferenceInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, color: colors.foreground },
  flatPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flatPriceInput: { flex: 1, minWidth: 54, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, color: colors.foreground },
  removePrice: { fontSize: 12, color: colors.error },
  hoursPill: {
    width: 52,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hoursPillSelected: {
    borderColor: colors.forest600,
    backgroundColor: colors.forest50,
  },
  hoursPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.foreground,
  },
  hoursPillTextSelected: {
    color: colors.forest700,
  },

  // Zip
  zipInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.foreground,
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
  },

  // Stripe
  stripeCard: {
    marginTop: 24,
  },
  stripeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stripeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stripeDotGreen: {
    backgroundColor: colors.success,
  },
  stripeDotRed: {
    backgroundColor: colors.error,
  },
  stripeStatus: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 8,
  },
  stripeButton: {
    alignSelf: 'flex-start',
  },
  utilityCard: {
    marginTop: 16,
    paddingVertical: 0,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  utilityCopy: {
    flex: 1,
    gap: 2,
  },
  utilityLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.foreground,
  },
  utilitySublabel: {
    fontSize: 12,
    color: colors.muted,
  },
  utilityChevron: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.muted,
  },
  utilityDivider: {
    height: 1,
    backgroundColor: colors.border,
  },

  // Sign out
  signOutButton: {
    marginTop: 32,
  },

  bottomSpacer: {
    height: 40,
  },
});
