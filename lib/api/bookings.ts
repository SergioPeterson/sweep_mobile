import { apiClient } from './client';
import type { BookingRecurrence } from '../booking/recurrence';
import type { CleaningChecklist, PropertyPetInfo, PropertyType } from '../booking/property';
import type { CleaningChecklistCompletion } from '../booking/checklist';

export type CleanerCancellationReason =
  | 'sick'
  | 'emergency'
  | 'car_trouble'
  | 'scheduling_conflict'
  | 'other';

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
    creditApplied: number;
    tip: number;
    totalWithTip: number;
  };
  propertyProfile?: {
    label?: string;
    type?: PropertyType;
    bedrooms?: number;
    bathrooms?: number;
    squareFeet?: number;
    parkingInfo?: string;
    photoUrls?: string[];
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
  seriesId?: string | null;
  rescheduleCount?: number;
  lastRescheduledAt?: string | null;
  parkingInfo?: string;
  specialInstructions?: string;
  cleaningChecklist?: CleaningChecklist | null;
  petInfo?: PropertyPetInfo | null;
  petSummary?: string | null;
  cleaningChecklistCompletion?: CleaningChecklistCompletion | null;
  reviewId?: string;
  createdAt: string;
}

export type DisputeCategory =
  | 'quality'
  | 'damage'
  | 'no_show'
  | 'incomplete'
  | 'other';

export interface BookingSeriesSummary {
  id: string;
  status: 'active' | 'paused' | 'cancelled';
  discountBps: number;
  upcoming: Array<{
    id: string;
    startTime: string;
    endTime: string;
    status: string;
    seriesPosition: number | null;
  }>;
}

export interface BookingRescheduleAvailability {
  date: string;
  slots: Array<{ startTime: string; endTime: string; available: boolean }>;
  policy: {
    rescheduleCount: number;
    maxReschedules: number;
    remainingReschedules: number;
    isLateWindow: boolean;
    firstLateRescheduleWaived: boolean;
    minimumStartTime: string;
    originalStartTime: string;
    originalEndTime: string;
  };
}

export interface HoldPricing {
  baseRateCents: number;
  hours: number;
  subtotalCents: number;
  serviceAddonsCents: number;
  suppliesProvidedByCleaner: boolean;
  suppliesSurchargeCents: number;
  recurringDiscountCents: number;
  recurringDiscountBps?: number;
  platformFeeCents: number;
  totalCents: number;
  creditAppliedCents: number;
  customerTotalCents: number;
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

export async function cancelBookingAsCleaner(
  id: string,
  reason: CleanerCancellationReason,
): Promise<void> {
  await apiClient.post(`/bookings/${id}/cancel-by-cleaner`, { reason });
}

export async function startBooking(id: string): Promise<void> {
  await apiClient.post(`/bookings/${id}/start`, {});
}

export async function completeBooking(
  id: string,
  checklistCompletion?: CleaningChecklistCompletion | null,
): Promise<void> {
  await apiClient.post(
    `/bookings/${id}/complete`,
    checklistCompletion ? { checklistCompletion } : {},
  );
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

export async function getBookingRescheduleAvailability(
  bookingId: string,
  date: string,
): Promise<BookingRescheduleAvailability> {
  const response = await apiClient.get(`/bookings/${bookingId}/reschedule/availability`, {
    params: { date },
  });
  return response.data;
}

export async function rescheduleBooking(
  bookingId: string,
  params: { startTime: string; endTime: string },
): Promise<Booking> {
  const response = await apiClient.post(`/bookings/${bookingId}/reschedule`, params);
  return response.data.booking;
}

export async function getBookingSeries(bookingId: string): Promise<BookingSeriesSummary> {
  const response = await apiClient.get(`/bookings/${bookingId}/series`);
  return response.data.series;
}

export async function pauseBookingSeries(bookingId: string): Promise<void> {
  await apiClient.post(`/bookings/${bookingId}/series/pause`, {});
}

export async function resumeBookingSeries(bookingId: string): Promise<void> {
  await apiClient.post(`/bookings/${bookingId}/series/resume`, {});
}

export async function cancelBookingSeries(bookingId: string): Promise<void> {
  await apiClient.post(`/bookings/${bookingId}/series/cancel`, {});
}

export async function skipNextBookingSeriesVisit(
  bookingId: string,
): Promise<{ skippedBookingId: string }> {
  const response = await apiClient.post(`/bookings/${bookingId}/series/skip-next`, {});
  return response.data;
}

export async function createHold(params: {
  cleanerId: string;
  startTime: string;
  endTime: string;
  bedrooms?: number;
  bathrooms?: number;
  suppliesProvidedByCleaner?: boolean;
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
  parkingInfo?: string;
  specialInstructions?: string;
  cleaningChecklist?: CleaningChecklist | null;
  propertyLabel?: string;
  propertyType?: PropertyType;
  squareFeet?: number;
  photoUrls?: string[] | null;
  petInfo?: PropertyPetInfo | null;
}): Promise<Booking> {
  const response = await apiClient.post('/booking/confirm', params);
  return response.data.booking;
}
