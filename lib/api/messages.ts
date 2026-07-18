import { apiClient } from './client';

export interface BookingMessage {
  id: string;
  senderId: string;
  recipientId: string;
  body: string | null;
  originalBody: string | null;
  translatedFromLanguage: 'en' | 'es' | null;
  photoUrls: string[];
  moderationStatus: 'visible' | 'flagged' | 'removed';
  moderationNote: string | null;
  createdAt: string;
  readAt: string | null;
  sender: { name: string; preferredLanguage: 'en' | 'es' };
}

export interface BookingMessageThread {
  bookingId: string;
  readOnly: boolean;
  canSend: boolean;
  retainedUntil: string | null;
  counterpart: { id: string; name: string; preferredLanguage: 'en' | 'es' };
  messages: BookingMessage[];
}

export async function getBookingMessageThread(bookingId: string): Promise<BookingMessageThread> {
  const response = await apiClient.get(`/bookings/${bookingId}/messages`);
  return response.data.thread;
}

export async function sendBookingMessage(
  bookingId: string,
  params: { body?: string; photoUrls?: string[] },
): Promise<BookingMessage> {
  const response = await apiClient.post(`/bookings/${bookingId}/messages`, params);
  return response.data.message;
}

export async function moderateBookingMessage(params: {
  bookingId: string;
  messageId: string;
  action: 'flag' | 'remove' | 'restore';
}): Promise<void> {
  await apiClient.post(
    `/admin/bookings/${params.bookingId}/messages/${params.messageId}/moderate`,
    { action: params.action },
  );
}
