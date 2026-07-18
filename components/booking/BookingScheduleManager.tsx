import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelBookingSeries,
  getBookingRescheduleAvailability,
  getBookingSeries,
  pauseBookingSeries,
  rescheduleBooking,
  resumeBookingSeries,
  skipNextBookingSeriesVisit,
  type Booking,
} from '@/lib/api/bookings';
import {
  buildUpcomingRescheduleDates,
  formatRescheduleDate,
  getRescheduleWarning,
} from '@/lib/booking/reschedule';
import { colors } from '@/lib/constants/colors';
import { Button, Card } from '@/components/ui';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatVisit(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function BookingScheduleManager({
  booking,
  onChanged,
}: {
  booking: Booking;
  onChanged: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const dates = buildUpcomingRescheduleDates();
  const [showReschedule, setShowReschedule] = useState(false);
  const [selectedDate, setSelectedDate] = useState(dates[0] ?? '');
  const [selectedSlot, setSelectedSlot] = useState<{ startTime: string; endTime: string } | null>(null);
  const rescheduleCount = booking.rescheduleCount ?? 0;
  const canReschedule = booking.status === 'confirmed' && rescheduleCount < 2;
  const warning = getRescheduleWarning(booking.startTime, rescheduleCount);

  const availabilityQuery = useQuery({
    queryKey: ['booking-reschedule-availability', booking.id, selectedDate],
    queryFn: () => getBookingRescheduleAvailability(booking.id, selectedDate),
    enabled: showReschedule && Boolean(selectedDate),
  });
  const seriesQuery = useQuery({
    queryKey: ['booking-series', booking.id],
    queryFn: () => getBookingSeries(booking.id),
    enabled: Boolean(booking.seriesId),
  });

  const invalidateSchedule = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['booking-series', booking.id] }),
      queryClient.invalidateQueries({ queryKey: ['booking-reschedule-availability', booking.id] }),
      onChanged(),
    ]);
  };

  const rescheduleMutation = useMutation({
    mutationFn: () => {
      if (!selectedSlot) throw new Error('Choose an available time.');
      return rescheduleBooking(booking.id, selectedSlot);
    },
    onSuccess: async () => {
      await invalidateSchedule();
      setShowReschedule(false);
      setSelectedSlot(null);
      Alert.alert('Booking rescheduled', 'Your cleaner has been notified of the new time.');
    },
    onError: (error: Error) => Alert.alert('Booking not rescheduled', error.message || 'That time may no longer be available.'),
  });
  const pauseMutation = useMutation({ mutationFn: () => pauseBookingSeries(booking.id), onSuccess: invalidateSchedule, onError: () => Alert.alert('Series not paused', 'Please try again.') });
  const resumeMutation = useMutation({ mutationFn: () => resumeBookingSeries(booking.id), onSuccess: invalidateSchedule, onError: () => Alert.alert('Series not resumed', 'Please try again.') });
  const skipMutation = useMutation({ mutationFn: () => skipNextBookingSeriesVisit(booking.id), onSuccess: invalidateSchedule, onError: () => Alert.alert('Visit not skipped', 'Please try again.') });
  const cancelMutation = useMutation({ mutationFn: () => cancelBookingSeries(booking.id), onSuccess: invalidateSchedule, onError: () => Alert.alert('Series not cancelled', 'Please try again.') });
  const isSeriesMutating = pauseMutation.isPending || resumeMutation.isPending || skipMutation.isPending || cancelMutation.isPending;
  const series = seriesQuery.data;

  return (
    <View style={styles.container}>
      {canReschedule ? (
        <Card style={styles.card}>
          <Text style={styles.title}>Need a different time?</Text>
          <Text style={styles.body}>You can reschedule this booking {Math.max(0, 2 - rescheduleCount)} more time{2 - rescheduleCount === 1 ? '' : 's'}.</Text>
          {!showReschedule ? (
            <Button title="Reschedule booking" variant="secondary" onPress={() => setShowReschedule(true)} />
          ) : (
            <View style={styles.flow}>
              {warning ? <Text style={styles.warning}>{warning}</Text> : null}
              <Text style={styles.label}>Choose a date</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
                {dates.map((date) => {
                  const selected = date === selectedDate;
                  return (
                    <Pressable key={date} onPress={() => { setSelectedDate(date); setSelectedSlot(null); }} style={[styles.choice, selected && styles.choiceSelected]}>
                      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{formatRescheduleDate(date)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={styles.label}>Available times</Text>
              {availabilityQuery.isLoading ? <ActivityIndicator color={colors.forest700} /> : null}
              {availabilityQuery.isError ? <Text style={styles.error}>We could not load availability for this date.</Text> : null}
              <View style={styles.slotGrid}>
                {(availabilityQuery.data?.slots ?? []).map((slot) => {
                  const selected = selectedSlot?.startTime === slot.startTime;
                  return (
                    <Pressable key={slot.startTime} onPress={() => setSelectedSlot(slot)} style={[styles.choice, selected && styles.choiceSelected]}>
                      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{formatTime(slot.startTime)} - {formatTime(slot.endTime)}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {!availabilityQuery.isLoading && availabilityQuery.data?.slots.length === 0 ? <Text style={styles.body}>No times are available on this date. Try another day.</Text> : null}
              <View style={styles.buttonRow}>
                <Button title="Confirm new time" disabled={!selectedSlot || rescheduleMutation.isPending} loading={rescheduleMutation.isPending} onPress={() => rescheduleMutation.mutate()} style={styles.flexButton} />
                <Button title="Close" variant="secondary" disabled={rescheduleMutation.isPending} onPress={() => { setShowReschedule(false); setSelectedSlot(null); }} style={styles.flexButton} />
              </View>
            </View>
          )}
        </Card>
      ) : null}

      {booking.seriesId ? (
        <Card style={styles.card}>
          <View style={styles.seriesHeader}>
            <View style={styles.seriesCopy}>
              <Text style={styles.title}>Recurring booking series</Text>
              <Text style={styles.body}>Manage this booking and its future visits together.</Text>
            </View>
            {series ? <Text style={[styles.status, series.status === 'active' ? styles.activeStatus : styles.inactiveStatus]}>{series.status}</Text> : null}
          </View>
          {seriesQuery.isLoading ? <ActivityIndicator color={colors.forest700} /> : null}
          {seriesQuery.isError ? <Text style={styles.error}>We could not load this booking series.</Text> : null}
          {series?.upcoming.length ? (
            <View style={styles.visitList}>
              <Text style={styles.label}>Upcoming visits</Text>
              {series.upcoming.slice(0, 4).map((visit) => (
                <View key={visit.id} style={styles.visitRow}>
                  <Text style={styles.visitDate}>{formatVisit(visit.startTime)}</Text>
                  <Text style={styles.visitTime}>{formatTime(visit.startTime)} - {formatTime(visit.endTime)}</Text>
                </View>
              ))}
            </View>
          ) : series ? <Text style={styles.body}>No upcoming visits remain in this series.</Text> : null}
          {series?.status === 'active' ? (
            <View style={styles.seriesButtons}>
              <Button title="Pause series" size="sm" variant="secondary" disabled={isSeriesMutating} loading={pauseMutation.isPending} onPress={() => pauseMutation.mutate()} style={styles.flexButton} />
              <Button title="Skip next visit" size="sm" variant="secondary" disabled={isSeriesMutating || series.upcoming.length === 0} loading={skipMutation.isPending} onPress={() => Alert.alert('Skip next visit', 'Skip the next confirmed visit in this series?', [{ text: 'Keep visit', style: 'cancel' }, { text: 'Skip visit', onPress: () => skipMutation.mutate() }])} style={styles.flexButton} />
            </View>
          ) : null}
          {series?.status === 'paused' ? <Button title="Resume series" size="sm" disabled={isSeriesMutating} loading={resumeMutation.isPending} onPress={() => resumeMutation.mutate()} /> : null}
          {series && series.status !== 'cancelled' ? <Button title="Cancel entire series" size="sm" variant="destructive" disabled={isSeriesMutating} loading={cancelMutation.isPending} onPress={() => Alert.alert('Cancel entire series', 'This cancels every future visit in the series. This cannot be undone.', [{ text: 'Keep series', style: 'cancel' }, { text: 'Cancel series', style: 'destructive', onPress: () => cancelMutation.mutate() }])} /> : null}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 12 },
  title: { color: colors.foreground, fontSize: 16, fontWeight: '700' },
  body: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  label: { color: colors.foreground, fontSize: 13, fontWeight: '700' },
  flow: { gap: 11 },
  warning: { color: '#92400E', backgroundColor: '#FFFBEB', borderRadius: 9, padding: 10, fontSize: 13, lineHeight: 19 },
  error: { color: colors.error, backgroundColor: '#FEF2F2', borderRadius: 9, padding: 10, fontSize: 13 },
  dateRow: { gap: 8 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { borderColor: colors.border, borderWidth: 1, borderRadius: 999, backgroundColor: colors.white, paddingHorizontal: 11, paddingVertical: 8 },
  choiceSelected: { borderColor: colors.forest700, backgroundColor: colors.forest50 },
  choiceText: { color: colors.slate600, fontSize: 12, fontWeight: '600' },
  choiceTextSelected: { color: colors.forest700 },
  buttonRow: { flexDirection: 'row', gap: 9 },
  flexButton: { flex: 1 },
  seriesHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  seriesCopy: { flex: 1, gap: 4 },
  status: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '700', textTransform: 'capitalize', overflow: 'hidden' },
  activeStatus: { color: colors.forest700, backgroundColor: colors.forest50 },
  inactiveStatus: { color: colors.slate600, backgroundColor: colors.slate100 },
  visitList: { gap: 7 },
  visitRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 7 },
  visitDate: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  visitTime: { color: colors.slate600, fontSize: 12 },
  seriesButtons: { flexDirection: 'row', gap: 9 },
});
