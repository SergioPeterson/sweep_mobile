import { useLocalSearchParams } from 'expo-router';
import { BookingMessageThread } from '@/components/messages/BookingMessageThread';

export default function CleanerBookingMessagesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BookingMessageThread bookingId={id!} actorRole="cleaner" />;
}
