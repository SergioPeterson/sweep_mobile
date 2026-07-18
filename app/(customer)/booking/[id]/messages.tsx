import { useLocalSearchParams } from 'expo-router';
import { BookingMessageThread } from '@/components/messages/BookingMessageThread';

export default function CustomerBookingMessagesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BookingMessageThread bookingId={id!} actorRole="customer" />;
}
