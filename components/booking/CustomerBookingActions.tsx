import { useMemo, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, Card } from '@/components/ui';
import {
  confirmBookingCompletion,
  createDispute,
  createTip,
  type Booking,
  type DisputeCategory,
} from '@/lib/api/bookings';
import { submitReview } from '@/lib/api/reviews';
import { uploadImage } from '@/lib/api/uploads';
import { getApiErrorMessage } from '@/lib/api/errors';
import {
  getCustomerBookingActionState,
  getTipPresets,
  parseCustomTipCents,
} from '@/lib/booking/customerActions';
import { colors } from '@/lib/constants/colors';
import { formatUsdFromCents } from '@/lib/format';

const disputeCategories: Array<{
  value: DisputeCategory;
  label: string;
}> = [
  { value: 'quality', label: 'Quality' },
  { value: 'damage', label: 'Damage' },
  { value: 'no_show', label: 'No-show' },
  { value: 'incomplete', label: 'Incomplete' },
  { value: 'other', label: 'Other' },
];

interface CustomerBookingActionsProps {
  booking: Booking;
  onChanged: () => Promise<unknown> | void;
}

export function CustomerBookingActions({
  booking,
  onChanged,
}: CustomerBookingActionsProps) {
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [showCustomTip, setShowCustomTip] = useState(false);
  const [customTip, setCustomTip] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [disputeCategory, setDisputeCategory] =
    useState<DisputeCategory>('quality');
  const [disputeDescription, setDisputeDescription] = useState('');
  const [disputePhotos, setDisputePhotos] = useState<
    ImagePicker.ImagePickerAsset[]
  >([]);

  const actionState = useMemo(
    () => getCustomerBookingActionState(booking),
    [booking],
  );
  const tipPresets = useMemo(
    () => getTipPresets(booking.total),
    [booking.total],
  );

  const confirmMutation = useMutation({
    mutationFn: () => confirmBookingCompletion(booking.id),
    onSuccess: async () => {
      await onChanged();
      Alert.alert(
        'Cleaning confirmed',
        'Thanks for confirming. Your cleaner can now receive their payout.',
      );
    },
    onError: (error) =>
      Alert.alert(
        'Could not confirm',
        getApiErrorMessage(error, 'Please try again.'),
      ),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      submitReview({
        bookingId: booking.id,
        rating,
        ...(reviewText.trim() ? { text: reviewText.trim() } : {}),
      }),
    onSuccess: async () => {
      setShowReview(false);
      setReviewText('');
      await onChanged();
      Alert.alert('Review submitted', 'Thanks for sharing your experience.');
    },
    onError: (error) =>
      Alert.alert(
        'Could not submit review',
        getApiErrorMessage(error, 'Please try again.'),
      ),
  });

  const tipMutation = useMutation({
    mutationFn: (amountCents: number) => createTip(booking.id, amountCents),
    onSuccess: async () => {
      setShowCustomTip(false);
      setCustomTip('');
      await onChanged();
      Alert.alert('Tip sent', '100% of your tip goes to your cleaner.');
    },
    onError: (error) =>
      Alert.alert(
        'Could not send tip',
        getApiErrorMessage(error, 'Please try again.'),
      ),
  });

  const disputeMutation = useMutation({
    mutationFn: async () => {
      const photoUrls: string[] = [];
      for (const photo of disputePhotos) {
        photoUrls.push(await uploadImage(photo, 'dispute'));
      }
      return createDispute(booking.id, {
        category: disputeCategory,
        description: disputeDescription.trim(),
        ...(photoUrls.length > 0 ? { photoUrls } : {}),
      });
    },
    onSuccess: async () => {
      setShowDispute(false);
      setDisputeDescription('');
      setDisputePhotos([]);
      await onChanged();
      Alert.alert(
        'Problem reported',
        "We're reviewing your report. You'll hear back within 24 hours.",
      );
    },
    onError: (error) =>
      Alert.alert(
        'Could not submit report',
        getApiErrorMessage(error, 'Please try again.'),
      ),
  });

  const sendTip = (amountCents: number) => {
    Alert.alert(
      'Send tip?',
      `${formatUsdFromCents(amountCents)} will be charged to your saved card and sent to your cleaner.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send Tip', onPress: () => tipMutation.mutate(amountCents) },
      ],
    );
  };

  const pickDisputePhotos = async () => {
    const remaining = 5 - disputePhotos.length;
    if (remaining <= 0) {
      Alert.alert('Photo limit reached', 'You can attach up to 5 photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
    });

    if (!result.canceled) {
      setDisputePhotos((current) => {
        const unique = result.assets.filter(
          (asset) => !current.some((item) => item.uri === asset.uri),
        );
        return [...current, ...unique].slice(0, 5);
      });
    }
  };

  const customTipCents = parseCustomTipCents(customTip, booking.total);

  return (
    <View style={styles.container}>
      {actionState.canConfirm ? (
        <Card style={styles.card}>
          <Text style={styles.title}>How did everything look?</Text>
          <Text style={styles.description}>
            Confirm the cleaning to release the payout, or report an issue for
            support to review.
          </Text>
          <Button
            title="Looks great"
            onPress={() => confirmMutation.mutate()}
            loading={confirmMutation.isPending}
          />
          <Button
            title="There's an issue"
            variant="destructive"
            onPress={() => setShowDispute(true)}
            disabled={confirmMutation.isPending}
          />
        </Card>
      ) : booking.customerConfirmed ? (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>Cleaning confirmed</Text>
        </View>
      ) : null}

      {actionState.canReview ? (
        <Card style={styles.card}>
          <Text style={styles.title}>Leave a review</Text>
          {showReview ? (
            <>
              <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <TouchableOpacity
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={`${value} star${value === 1 ? '' : 's'}`}
                    onPress={() => setRating(value)}
                  >
                    <Text
                      style={[
                        styles.star,
                        value <= rating && styles.starSelected,
                      ]}
                    >
                      ★
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={reviewText}
                onChangeText={setReviewText}
                placeholder="How was your cleaning experience?"
                placeholderTextColor={colors.muted}
                multiline
                style={styles.textArea}
              />
              <Button
                title="Submit review"
                onPress={() => reviewMutation.mutate()}
                loading={reviewMutation.isPending}
              />
              <Button
                title="Not now"
                variant="ghost"
                onPress={() => setShowReview(false)}
                disabled={reviewMutation.isPending}
              />
            </>
          ) : (
            <Button
              title="Rate this cleaning"
              variant="secondary"
              onPress={() => setShowReview(true)}
            />
          )}
        </Card>
      ) : booking.reviewId ? (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>Review submitted</Text>
        </View>
      ) : null}

      {actionState.canTip ? (
        <Card style={styles.card}>
          <Text style={styles.title}>Leave a tip</Text>
          <Text style={styles.description}>100% goes to your cleaner.</Text>
          <View style={styles.tipRow}>
            {tipPresets.map((preset) => (
              <TouchableOpacity
                key={preset.percent}
                style={styles.tipPreset}
                disabled={tipMutation.isPending}
                onPress={() => sendTip(preset.amountCents)}
              >
                <Text style={styles.tipPercent}>{preset.percent}%</Text>
                <Text style={styles.tipAmount}>
                  {formatUsdFromCents(preset.amountCents)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {showCustomTip ? (
            <>
              <TextInput
                value={customTip}
                onChangeText={setCustomTip}
                placeholder="Custom amount in dollars"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                style={styles.input}
              />
              <Button
                title="Send custom tip"
                onPress={() => customTipCents && sendTip(customTipCents)}
                disabled={!customTipCents || tipMutation.isPending}
              />
            </>
          ) : (
            <Button
              title="Custom tip"
              variant="secondary"
              onPress={() => setShowCustomTip(true)}
            />
          )}
        </Card>
      ) : booking.tip ? (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>
            Tip sent: {formatUsdFromCents(Math.round(booking.tip.amount * 100))}
          </Text>
        </View>
      ) : null}

      {booking.dispute ? (
        <View style={styles.disputeBanner}>
          <Text style={styles.disputeTitle}>Dispute filed</Text>
          <Text style={styles.disputeText}>
            We're reviewing your report. You'll hear back within 24 hours.
          </Text>
          <Text style={styles.disputeText}>
            {booking.dispute.reason}: {booking.dispute.details}
          </Text>
        </View>
      ) : actionState.canDispute ? (
        <Card style={styles.card}>
          <Button
            title="Report a problem"
            variant="secondary"
            onPress={() => setShowDispute((current) => !current)}
          />
          {showDispute ? (
            <>
              <Text style={styles.fieldLabel}>Issue category</Text>
              <View style={styles.categoryRow}>
                {disputeCategories.map((category) => (
                  <TouchableOpacity
                    key={category.value}
                    style={[
                      styles.category,
                      disputeCategory === category.value &&
                        styles.categorySelected,
                    ]}
                    onPress={() => setDisputeCategory(category.value)}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        disputeCategory === category.value &&
                          styles.categoryTextSelected,
                      ]}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.fieldLabel}>Tell us what happened</Text>
              <TextInput
                value={disputeDescription}
                onChangeText={setDisputeDescription}
                placeholder="Describe the problem and what outcome you need."
                placeholderTextColor={colors.muted}
                multiline
                style={styles.textArea}
              />
              <Button
                title={`Add photos (${disputePhotos.length}/5)`}
                variant="secondary"
                onPress={pickDisputePhotos}
                disabled={disputePhotos.length >= 5 || disputeMutation.isPending}
              />
              {disputePhotos.map((photo, index) => (
                <View key={photo.uri} style={styles.photoRow}>
                  <Text numberOfLines={1} style={styles.photoName}>
                    {photo.fileName ?? `Photo ${index + 1}`}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setDisputePhotos((current) =>
                        current.filter((item) => item.uri !== photo.uri),
                      )
                    }
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <Button
                title="Submit report"
                onPress={() => disputeMutation.mutate()}
                loading={disputeMutation.isPending}
                disabled={!disputeDescription.trim()}
              />
            </>
          ) : null}
        </Card>
      ) : null}

      <Button
        title="Book this cleaner again"
        variant="secondary"
        onPress={() =>
          router.push(`/(customer)/cleaner/${booking.cleanerId}/book` as never)
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 12 },
  title: { fontSize: 17, fontWeight: '700', color: colors.foreground },
  description: { fontSize: 14, lineHeight: 20, color: colors.slate600 },
  successBanner: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.forest200,
    backgroundColor: colors.forest50,
    padding: 14,
  },
  successText: { color: colors.forest800, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', gap: 8 },
  star: { fontSize: 32, color: colors.slate300 },
  starSelected: { color: colors.amber500 },
  tipRow: { flexDirection: 'row', gap: 8 },
  tipPreset: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
  },
  tipPercent: { color: colors.forest700, fontWeight: '700' },
  tipAmount: { color: colors.slate600, fontSize: 12, marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.foreground,
    backgroundColor: colors.white,
  },
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    color: colors.foreground,
    backgroundColor: colors.white,
    textAlignVertical: 'top',
  },
  disputeBanner: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
    padding: 14,
    gap: 4,
  },
  disputeTitle: { color: '#92400E', fontWeight: '700' },
  disputeText: { color: '#92400E', lineHeight: 19 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.slate600 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categorySelected: {
    borderColor: colors.forest700,
    backgroundColor: colors.forest50,
  },
  categoryText: { color: colors.slate600, fontSize: 13 },
  categoryTextSelected: { color: colors.forest800, fontWeight: '600' },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  photoName: { flex: 1, color: colors.slate600, fontSize: 13 },
  removeText: { color: colors.error, fontWeight: '600', fontSize: 13 },
});
