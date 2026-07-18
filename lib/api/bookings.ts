import { apiClient } from './client';
import type { BookingRecurrence } from '../booking/recurrence';

export interface Booking {
  id: string;
  customerId: string;
  cleanerId: string;
  cleanerName?: string;
  status:
    | 'confirmed'
    | 'in_progress'
    | 'completed'
    | 'cancelled_by_customer'
    | 'cancelled_by_cleaner'
    | 'disputed';
  startTime: string;
  endTime: string;
  recurrence?: BookingRecurrence | null;
  hours?: number;
  total: number;
  pricing?: {
    subtotal: number;
    platformFee: number;
    tip: number;
    totalWithTip: number;
  };
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    unit?: string;
  };
  accessInstructions?: string;
  tip?: {
    id: string;
    amount: number;
    status: string;
    payoutStatus: string;
    createdAt: string;
  } | null;
  dispute?: {
    id: string;
    status: string;
    reason: string;
    category: DisputeCategory;
    details: string;
    photoUrls: string[];
    createdAt: string;
  } | null;
  canTipUntil?: string | null;
  customerConfirmed?: boolean;
  reviewId?: string;
  createdAt: string;
}

export type DisputeCategory =
  | 'quality'
  | 'damage'
  | 'no_show'
  | 'incomplete'
  | 'other';

export interface HoldPricing {
  baseRateCents: number;
  hours: number;
  subtotalCents: number;
  serviceAddonsCents: number;
  platformFeeCents: number;
  totalCents: number;
  cleanerPayoutCents: number;
}

export interface BookingHold {
  id: string;
  cleanerId: string;
  cleanerName?: string;
  cleanerRate?: number;
  startTime: string;
  endTime: string;
  recurrence?: BookingRecurrence | null;
  expiresAt: string;
  pricing: HoldPricing;
}

export async function getBookings(): Promise<Booking[]> {
  const response = await apiClient.get('/me/bookings');
  return response.data.bookings ?? response.data;
}

export async function getBookingById(id: string): Promise<Booking> {
  const response = await apiClient.get(`/bookings/${id}`);
  return response.data.booking ?? response.data;
}

export async function cancelBooking(
  id: string,
  reason: string = 'Customer requested cancellation',
): Promise<void> {
  await apiClient.post(`/bookings/${id}/cancel`, { reason });
}

export async function startBooking(id: string): Promise<void> {
  await apiClient.post(`/bookings/${id}/start`, {});
}

export async function completeBooking(id: string): Promise<void> {
  await apiClient.post(`/bookings/${id}/complete`, {});
}

export async function confirmBookingCompletion(
  bookingId: string,
): Promise<{ success: boolean; alreadyConfirmed?: boolean }> {
  const response = await apiClient.post(
    `/bookings/${bookingId}/customer-confirm`,
    {},
  );
  return response.data;
}

export async function createTip(
  bookingId: string,
  amountCents: number,
): Promise<{
  tip: { id: string; amount: number; status: string; createdAt: string };
}> {
  const response = await apiClient.post(`/bookings/${bookingId}/tip`, {
    amountCents,
  });
  return response.data;
}

export async function createDispute(
  bookingId: string,
  params: {
    category: DisputeCategory;
    description: string;
    photoUrls?: string[];
  },
): Promise<{
  dispute: {
    id: string;
    bookingId: string;
    reason: string;
    category: DisputeCategory;
    details: string;
    photoUrls: string[];
    status: string;
    createdAt: string;
  };
}> {
  const response = await apiClient.post(
    `/bookings/${bookingId}/dispute`,
    params,
  );
  return response.data;
}

export async function createHold(params: {
  cleanerId: string;
  startTime: string;
  endTime: string;
  recurrence?: BookingRecurrence | null;
}): Promise<BookingHold> {
  const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const response = await apiClient.post('/booking/holds', params, {
    headers: { 'X-Idempotency-Key': idempotencyKey },
  });
  return response.data.hold;
}

export async function getHold(holdId: string): Promise<BookingHold> {
  const response = await apiClient.get(`/booking/holds/${holdId}`);
  return response.data.hold;
}

export async function createPaymentIntent(
  holdId: string,
): Promise<{ clientSecret: string; paymentIntentId: string }> {
  const response = await apiClient.post('/payments/create-intent', { holdId });
  return response.data;
}

export async function confirmBooking(params: {
  holdId: string;
  paymentIntentId: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    unit?: string;
  };
  accessInstructions?: string;
}): Promise<Booking> {
  const response = await apiClient.post('/booking/confirm', params);
  return response.data.booking;
}
