import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelBookingAsCleaner,
  completeBooking,
  getBookingById,
  startBooking,
  type CleanerCancellationReason,
} from '@/lib/api/bookings';
import type { CleanerDashboardResponse } from '@/lib/api/cleaners';
import {
  buildChecklistCompletion,
  CLEANING_CHECKLIST_TEMPLATE,
  validateChecklistCompletion,
  type CleaningChecklistCompletion,
} from '@/lib/booking/checklist';
import { PROPERTY_PET_STAY_OPTIONS } from '@/lib/booking/property';
import { colors } from '@/lib/constants/colors';
import { Button, Card, LoadingScreen, StatusBadge } from '@/components/ui';

const CANCELLATION_REASONS: Array<{ value: CleanerCancellationReason; label: string }> = [
  { value: 'sick', label: 'Sick' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'car_trouble', label: 'Car trouble' },
  { value: 'scheduling_conflict', label: 'Scheduling conflict' },
  { value: 'other', label: 'Other' },
];

function formatDateTime(startTime: string, endTime: string) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  return `${start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · ${start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </Card>
  );
}

export default function CleanerBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showCompletion, setShowCompletion] = useState(false);
  const [completion, setCompletion] = useState<CleaningChecklistCompletion | null>(null);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [showCancellation, setShowCancellation] = useState(false);
  const [cancellationReason, setCancellationReason] = useState<CleanerCancellationReason>('sick');

  const bookingQuery = useQuery({
    queryKey: ['booking', id],
    queryFn: () => getBookingById(id),
    enabled: Boolean(id),
  });
  const booking = bookingQuery.data;
  const dashboard = queryClient.getQueryData<CleanerDashboardResponse>(['cleaner-dashboard']);
  const dashboardBooking = [
    ...(dashboard?.todaysBookings ?? []),
    ...(dashboard?.upcomingBookings ?? []),
  ].find((entry) => entry.id === id);

  useEffect(() => {
    if (booking?.cleaningChecklist && !completion) {
      setCompletion(buildChecklistCompletion(booking.cleaningChecklist));
    }
  }, [booking?.cleaningChecklist, completion]);

  const refreshBooking = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['booking', id] }),
      queryClient.invalidateQueries({ queryKey: ['cleaner-dashboard'] }),
    ]);
  };

  const startMutation = useMutation({
    mutationFn: () => startBooking(id),
    onSuccess: refreshBooking,
    onError: (error: Error) => Alert.alert('Job not started', error.message || 'Could not start this job.'),
  });
  const completeMutation = useMutation({
    mutationFn: () => completeBooking(id, completion),
    onSuccess: async () => {
      await refreshBooking();
      setShowCompletion(false);
    },
    onError: (error: Error) => Alert.alert('Job not completed', error.message || 'Could not complete this job.'),
  });
  const cancelMutation = useMutation({
    mutationFn: () => cancelBookingAsCleaner(id, cancellationReason),
    onSuccess: async () => {
      await refreshBooking();
      setShowCancellation(false);
    },
    onError: (error: Error) => Alert.alert('Booking not cancelled', error.message || 'Could not cancel this booking.'),
  });

  if (bookingQuery.isLoading) return <LoadingScreen />;
  if (!booking) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Booking unavailable</Text>
        <Text style={styles.bodyText}>This booking could not be loaded.</Text>
        <Button title="Back to dashboard" onPress={() => router.back()} />
      </View>
    );
  }

  const fullAddress = `${booking.address.street}${booking.address.unit ? `, ${booking.address.unit}` : ''}, ${booking.address.city}, ${booking.address.state} ${booking.address.zip}`;
  const property = booking.propertyProfile;
  const stayLabel = PROPERTY_PET_STAY_OPTIONS.find((option) => option.value === booking.petInfo?.stayLocation)?.label;
  const canAct = booking.status === 'confirmed' || booking.status === 'in_progress';

  const submitCompletion = () => {
    const error = validateChecklistCompletion(booking.cleaningChecklist, completion);
    if (error) {
      setCompletionError(error);
      return;
    }
    setCompletionError(null);
    completeMutation.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Booking details' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Card style={styles.heroCard}>
          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text style={styles.customerName}>
                {dashboardBooking?.customer ?? 'Customer booking'}
              </Text>
              <Text style={styles.dateText}>{formatDateTime(booking.startTime, booking.endTime)}</Text>
            </View>
            <StatusBadge status={booking.status} />
          </View>
          <Text style={styles.totalText}>${booking.total.toFixed(2)}</Text>
        </Card>

        <DetailSection title="Address and arrival">
          <Text style={styles.primaryDetail}>{fullAddress}</Text>
          <Button
            title="Open directions"
            size="sm"
            variant="secondary"
            onPress={() => void Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(fullAddress)}`)}
          />
          {booking.accessInstructions ? <View style={styles.notice}><Text style={styles.noticeLabel}>Access instructions</Text><Text style={styles.noticeText}>{booking.accessInstructions}</Text></View> : null}
          {booking.parkingInfo || property?.parkingInfo ? <View style={styles.notice}><Text style={styles.noticeLabel}>Parking</Text><Text style={styles.noticeText}>{booking.parkingInfo ?? property?.parkingInfo}</Text></View> : null}
        </DetailSection>

        {property ? (
          <DetailSection title="Property">
            <Text style={styles.primaryDetail}>{property.label ?? property.type ?? 'Property details'}</Text>
            <Text style={styles.metaText}>{[
              property.type,
              property.bedrooms == null ? null : `${property.bedrooms} bedrooms`,
              property.bathrooms == null ? null : `${property.bathrooms} bathrooms`,
              property.squareFeet == null ? null : `${property.squareFeet} sq ft`,
            ].filter(Boolean).join(' · ')}</Text>
            {property.photoUrls?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
                {property.photoUrls.map((url) => <Image key={url} source={{ uri: url }} style={styles.photo} accessibilityLabel="Customer property" />)}
              </ScrollView>
            ) : null}
          </DetailSection>
        ) : null}

        {booking.petInfo?.pets.length ? (
          <DetailSection title="Pets">
            <Text style={styles.primaryDetail}>{booking.petSummary ?? booking.petInfo.pets.map((pet) => `${pet.count} ${pet.type}${pet.count === 1 ? '' : 's'}`).join(', ')}</Text>
            {booking.petInfo.pets.some((pet) => pet.names?.length) ? <Text style={styles.bodyText}>Names: {booking.petInfo.pets.flatMap((pet) => pet.names ?? []).join(', ')}</Text> : null}
            {stayLabel ? <Text style={styles.bodyText}>During the cleaning: {stayLabel}</Text> : null}
            {booking.petInfo.behaviorNotes ? <View style={styles.warningNotice}><Text style={styles.noticeLabel}>Behavior notes</Text><Text style={styles.noticeText}>{booking.petInfo.behaviorNotes}</Text></View> : null}
            {booking.petInfo.allergyNotes ? <View style={styles.warningNotice}><Text style={styles.noticeLabel}>Allergy or product notes</Text><Text style={styles.noticeText}>{booking.petInfo.allergyNotes}</Text></View> : null}
          </DetailSection>
        ) : null}

        {booking.specialInstructions ? (
          <DetailSection title="Special cleaning instructions">
            <Text style={styles.bodyText}>{booking.specialInstructions}</Text>
          </DetailSection>
        ) : null}

        {booking.cleaningChecklist ? (
          <DetailSection title="Cleaning checklist">
            {CLEANING_CHECKLIST_TEMPLATE.map((room) => {
              const priority = booking.cleaningChecklist?.rooms.find((entry) => entry.roomKey === room.roomKey)?.priority ?? 'standard';
              if (priority === 'skip') return null;
              return (
                <View key={room.roomKey} style={styles.summaryRoom}>
                  <View style={styles.roomHeader}><Text style={styles.roomTitle}>{room.label}</Text>{priority === 'priority' ? <Text style={styles.priorityBadge}>Priority</Text> : null}</View>
                  <Text style={styles.metaText}>{room.tasks.map((task) => task.label).join(' · ')}</Text>
                </View>
              );
            })}
          </DetailSection>
        ) : null}

        {showCompletion && booking.cleaningChecklist && completion ? (
          <DetailSection title="Complete the checklist">
            <Text style={styles.bodyText}>Uncheck anything unfinished and add a note explaining why.</Text>
            {CLEANING_CHECKLIST_TEMPLATE.map((room) => {
              const completedRoom = completion.rooms.find((entry) => entry.roomKey === room.roomKey);
              if (!completedRoom) return null;
              return (
                <View key={room.roomKey} style={styles.completionRoom}>
                  <Text style={styles.roomTitle}>{room.label}</Text>
                  {room.tasks.map((task) => {
                    const completedTask = completedRoom.tasks.find((entry) => entry.taskKey === task.taskKey);
                    if (!completedTask) return null;
                    return (
                      <View key={task.taskKey} style={styles.taskRow}>
                        <View style={styles.switchRow}><Text style={styles.taskLabel}>{task.label}</Text><Switch value={completedTask.completed} onValueChange={(completed) => setCompletion({ version: 1, rooms: completion.rooms.map((entry) => entry.roomKey === room.roomKey ? { ...entry, tasks: entry.tasks.map((entryTask) => entryTask.taskKey === task.taskKey ? { ...entryTask, completed } : entryTask) } : entry) })} trackColor={{ false: colors.slate300, true: colors.forest200 }} thumbColor={completedTask.completed ? colors.forest700 : colors.white} /></View>
                        {!completedTask.completed ? <TextInput value={completedTask.note ?? ''} onChangeText={(note) => setCompletion({ version: 1, rooms: completion.rooms.map((entry) => entry.roomKey === room.roomKey ? { ...entry, tasks: entry.tasks.map((entryTask) => entryTask.taskKey === task.taskKey ? { ...entryTask, note } : entryTask) } : entry) })} placeholder="Why was this left unfinished?" placeholderTextColor={colors.muted} multiline style={styles.noteInput} /> : null}
                      </View>
                    );
                  })}
                </View>
              );
            })}
            {completionError ? <Text style={styles.errorText}>{completionError}</Text> : null}
            <View style={styles.buttonRow}><Button title="Submit completion" loading={completeMutation.isPending} disabled={completeMutation.isPending} onPress={submitCompletion} style={styles.flexButton} /><Button title="Not yet" variant="secondary" onPress={() => setShowCompletion(false)} style={styles.flexButton} /></View>
          </DetailSection>
        ) : null}

        {showCancellation ? (
          <DetailSection title="Can't make this booking?">
            <Text style={styles.cancelWarning}>Cancelling affects your reliability score and bonus eligibility.</Text>
            <View style={styles.reasonGrid}>{CANCELLATION_REASONS.map((reason) => <Pressable key={reason.value} onPress={() => setCancellationReason(reason.value)} style={[styles.reasonChoice, cancellationReason === reason.value && styles.reasonChoiceSelected]}><Text style={[styles.reasonText, cancellationReason === reason.value && styles.reasonTextSelected]}>{reason.label}</Text></Pressable>)}</View>
            <View style={styles.buttonRow}><Button title="Confirm cancellation" variant="destructive" loading={cancelMutation.isPending} disabled={cancelMutation.isPending} onPress={() => Alert.alert('Cancel booking', 'This impacts your reliability score. Cancel this booking?', [{ text: 'Keep booking', style: 'cancel' }, { text: 'Cancel booking', style: 'destructive', onPress: () => cancelMutation.mutate() }])} style={styles.flexButton} /><Button title="Keep booking" variant="secondary" onPress={() => setShowCancellation(false)} style={styles.flexButton} /></View>
          </DetailSection>
        ) : null}

        <View style={styles.actions}>
          <Button
            title="Message customer"
            variant="secondary"
            onPress={() => router.push(`/(cleaner)/booking/${booking.id}/messages` as never)}
          />
        </View>

        {canAct ? (
          <View style={styles.actions}>
            {booking.status === 'confirmed' ? <Button title="Start job" loading={startMutation.isPending} disabled={startMutation.isPending} onPress={() => startMutation.mutate()} /> : null}
            {booking.status === 'in_progress' && !showCompletion ? <Button title="Complete job" onPress={() => booking.cleaningChecklist ? setShowCompletion(true) : completeMutation.mutate()} loading={completeMutation.isPending} disabled={completeMutation.isPending} /> : null}
            {!showCancellation ? <Button title="I can't make it" variant="ghost" onPress={() => setShowCancellation(true)} /> : null}
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40, gap: 13 },
  centered: { flex: 1, justifyContent: 'center', padding: 24, gap: 14, backgroundColor: colors.background },
  errorTitle: { color: colors.foreground, fontSize: 22, fontWeight: '700' },
  heroCard: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  headerCopy: { flex: 1, gap: 5 },
  customerName: { color: colors.foreground, fontSize: 20, fontWeight: '700' },
  dateText: { color: colors.slate600, fontSize: 14, lineHeight: 20 },
  totalText: { color: colors.forest700, fontSize: 21, fontWeight: '700' },
  sectionCard: { gap: 11 },
  sectionTitle: { color: colors.foreground, fontSize: 17, fontWeight: '700' },
  primaryDetail: { color: colors.foreground, fontSize: 15, fontWeight: '600', lineHeight: 21 },
  bodyText: { color: colors.slate600, fontSize: 14, lineHeight: 20 },
  metaText: { color: colors.slate500, fontSize: 12, lineHeight: 18, textTransform: 'capitalize' },
  notice: { backgroundColor: colors.forest50, borderRadius: 10, padding: 11, gap: 4 },
  warningNotice: { backgroundColor: '#FFFBEB', borderRadius: 10, padding: 11, gap: 4 },
  noticeLabel: { color: colors.foreground, fontSize: 13, fontWeight: '700' },
  noticeText: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  photoRow: { gap: 9 },
  photo: { width: 180, height: 120, borderRadius: 12, backgroundColor: colors.slate100 },
  summaryRoom: { borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 9, gap: 5 },
  roomHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roomTitle: { color: colors.foreground, fontSize: 14, fontWeight: '700', flex: 1 },
  priorityBadge: { color: colors.forest700, backgroundColor: colors.forest50, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  completionRoom: { gap: 8, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 10 },
  taskRow: { backgroundColor: colors.background, borderRadius: 10, padding: 10, gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  taskLabel: { color: colors.foreground, fontSize: 14, fontWeight: '600', flex: 1 },
  noteInput: { borderColor: colors.border, borderWidth: 1, borderRadius: 9, backgroundColor: colors.white, minHeight: 70, padding: 10, color: colors.foreground, textAlignVertical: 'top' },
  errorText: { color: colors.error, backgroundColor: '#FEF2F2', borderRadius: 9, padding: 10, fontSize: 13 },
  cancelWarning: { color: '#991B1B', backgroundColor: '#FEF2F2', borderRadius: 9, padding: 10, fontSize: 13, lineHeight: 19 },
  reasonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reasonChoice: { borderColor: colors.border, borderWidth: 1, borderRadius: 999, backgroundColor: colors.white, paddingHorizontal: 11, paddingVertical: 8 },
  reasonChoiceSelected: { borderColor: colors.error, backgroundColor: '#FEF2F2' },
  reasonText: { color: colors.slate600, fontSize: 13, fontWeight: '600' },
  reasonTextSelected: { color: '#991B1B' },
  buttonRow: { flexDirection: 'row', gap: 9 },
  flexButton: { flex: 1 },
  actions: { gap: 10, marginTop: 3 },
});
