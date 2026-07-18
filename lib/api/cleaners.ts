import { apiClient } from './client';
import type { CleaningChecklist, PropertyPetInfo, PropertyType } from '@/lib/booking/property';

export type CleanerServiceType =
  | 'standard'
  | 'deep_clean'
  | 'move_in_out'
  | 'inside_fridge'
  | 'inside_oven'
  | 'inside_cabinets'
  | 'laundry'
  | 'windows';

export interface Cleaner {
  id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  bio: string;
  canAcceptBookings?: boolean;
  baseRate?: number;
  hourlyRate?: number;
  minHours?: number;
  rating: number;
  reviewCount: number;
  radiusMeters?: number;
  serviceRadius?: number;
  distance?: number;
  location?: { lat: number; lng: number };
  petFriendly?: boolean;
  petPreferenceNotes?: string | null;
  bringsOwnSupplies?: boolean;
  suppliesSurcharge?: number;
  suppliesDescription?: string | null;
  backgroundCheckVerified?: boolean;
  backgroundCheckProvider?: string | null;
  independentlyInsured?: boolean;
}

export interface SearchCleanersParams {
  lat: number;
  lng: number;
  radiusMeters?: number;
  minRating?: number;
  /** Maximum hourly rate in integer cents. */
  maxRate?: number;
  services?: string[];
  sortBy?: 'distance' | 'rating' | 'price';
  petFriendlyOnly?: boolean;
  limit?: number;
  cursor?: string;
  date?: string;
  duration?: number;
}

export interface CleanerProfilePayload {
  bio: string;
  baseRate: number;
  minHours: number;
  radiusMeters: number;
  location: {
    lat: number;
    lng: number;
    address?: string;
    zip: string;
  };
  services: Array<{ type: CleanerServiceType; priceAddon: number }>;
  petFriendly?: boolean;
  petPreferenceNotes?: string;
  bringsOwnSupplies?: boolean;
  suppliesSurcharge?: number;
  suppliesDescription?: string;
  homeSizePrices?: Array<{ bedrooms: number; bathrooms: number; flatPrice: number }>;
}

export interface CleanerAvailabilityPayload {
  timezone: string;
  weeklySchedule: Partial<
    Record<
      'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday',
      Array<{ start: string; end: string }>
    >
  >;
}

export interface CleanerBlackout {
  id: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}

export type VerificationStatus =
  | 'not_started'
  | 'pending'
  | 'approved'
  | 'action_required'
  | 'rejected';

export interface DashboardBooking {
  id: string;
  customer: string;
  startTime: string;
  endTime: string;
  hours: number;
  total: number;
  status: string;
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
  propertyProfile?: {
    label?: string;
    type?: PropertyType;
    bedrooms?: number;
    bathrooms?: number;
    squareFeet?: number;
    parkingInfo?: string;
    photoUrls?: string[];
  };
  cleaningChecklist?: CleaningChecklist;
  petInfo?: PropertyPetInfo;
  petSummary?: string;
  services: string[];
}

export interface CleanerDashboardResponse {
  stats: {
    monthlyEarnings: number;
    weeklyEarnings: number;
    upcomingBookings: number;
    rating: number;
    reviewCount: number;
    totalJobs: number;
    completionRate: number;
  };
  earnings: {
    thisWeek: number;
    thisMonth: number;
    pendingPayout: number;
  };
  todaysBookings: DashboardBooking[];
  upcomingBookings: DashboardBooking[];
}

export interface EarningsTransaction {
  id: string;
  customer: string;
  completedAt: string;
  hours: number;
  amount: number;
  payoutStatus: string;
  paidAt: string | null;
}

export interface CleanerEarningsResponse {
  summary: {
    thisWeek: number;
    thisMonth: number;
    pendingPayout: number;
    totalAllTime: number;
  };
  transactions: EarningsTransaction[];
}

export interface CleanerProfileResponse {
  cleaner: {
    id: string;
    firstName: string;
    lastName: string;
    bio: string;
    baseRate: number;
    hourlyRate: number;
    minHours: number;
    radiusMeters: number;
    locationAddress: string;
    locationZip: string;
    location?: { lat: number; lng: number } | null;
    photoUrl: string | null;
    rating: number;
    reviewCount: number;
    status: string;
    stripeOnboardingComplete: boolean;
    backgroundCheck?: {
      status: VerificationStatus;
      verified: boolean;
      provider: string | null;
      submittedAt: string | null;
    };
    insurance?: {
      status: VerificationStatus;
      verified: boolean;
      hasOwnInsurance: boolean;
      provider: string | null;
      policyNumberLast4: string | null;
      proofUrl: string | null;
      submittedAt: string | null;
    };
    services: Array<{ type: string; addon: number }>;
    weeklySchedule: Record<string, Array<{ start: string; end: string }>>;
    petFriendly?: boolean;
    petPreferenceNotes?: string | null;
    supplies?: {
      bringsOwnSupplies: boolean;
      surcharge: number;
      description: string | null;
    };
    homeSizePrices?: Array<{ bedrooms: number; bathrooms: number; flatPrice: number }>;
  };
}

export interface CleanerReview {
  id: string;
  customer: string;
  rating: number;
  text: string;
  response: string | null;
  date: string;
  verified: boolean;
}

export interface CleanerReviewsResponse {
  reviews: CleanerReview[];
  meta: {
    total: number;
    averageRating: number;
    limit: number;
    offset: number;
  };
}

export async function searchCleaners(params: SearchCleanersParams): Promise<Cleaner[]> {
  const response = await apiClient.get('/search/cleaners', {
    params: { ...params, services: params.services?.join(',') },
  });
  return response.data.cleaners ?? response.data;
}

export async function getCleanerById(id: string): Promise<Cleaner> {
  const response = await apiClient.get(`/cleaners/${id}`);
  return response.data.cleaner ?? response.data;
}

export async function getCleanerProfile(): Promise<CleanerProfileResponse> {
  const response = await apiClient.get('/cleaner/profile');
  return response.data;
}

export async function getCleanerReviews(
  cleanerId: string,
  params?: { limit?: number; offset?: number },
): Promise<CleanerReviewsResponse> {
  const response = await apiClient.get(`/cleaners/${cleanerId}/reviews`, { params });
  return response.data;
}

export async function getCleanerAvailability(
  cleanerId: string,
  date: string,
  duration?: number,
): Promise<{
  slots: Array<{
    id?: string;
    startTime?: string;
    endTime?: string;
    start?: string;
    end?: string;
    available: boolean;
  }>;
}> {
  const response = await apiClient.get(`/cleaners/${cleanerId}/availability`, {
    params: { date, duration },
  });
  return response.data;
}

export async function saveCleanerProfile(
  payload: CleanerProfilePayload,
): Promise<{ cleaner: { id: string; bio: string; baseRate: number; status: string } }> {
  const response = await apiClient.post('/cleaner/profile', payload);
  return response.data;
}

export async function saveCleanerAvailability(
  payload: CleanerAvailabilityPayload,
): Promise<{
  availability: {
    timezone: string;
    weeklySchedule: Record<string, Array<{ start: string; end: string }>>;
  };
}> {
  const response = await apiClient.post('/cleaner/availability', payload);
  return response.data;
}

export async function getCleanerBlackouts(): Promise<CleanerBlackout[]> {
  const response = await apiClient.get('/cleaner/availability/blackouts');
  return response.data.blackouts ?? [];
}

export async function addCleanerBlackout(payload: {
  startTime: string;
  endTime: string;
  reason?: string;
}): Promise<CleanerBlackout> {
  const response = await apiClient.post('/cleaner/availability/blackouts', payload);
  return response.data.blackout;
}

export async function deleteCleanerBlackout(id: string): Promise<void> {
  await apiClient.delete(`/cleaner/availability/blackouts/${id}`);
}

export async function submitCleanerBackgroundCheck(payload: {
  consent: true;
  dateOfBirth: string;
}): Promise<void> {
  await apiClient.post('/cleaner/background-check', payload);
}

export async function submitCleanerInsurance(payload: {
  hasOwnInsurance: boolean;
  providerName?: string;
  policyNumberLast4?: string;
  proofUrl?: string;
}): Promise<void> {
  await apiClient.post('/cleaner/insurance', payload);
}

export async function startStripeConnect(): Promise<{ url: string; expiresAt: string }> {
  const response = await apiClient.post('/cleaner/stripe-connect', { returnTo: 'mobile' });
  return response.data;
}

export async function getCleanerDashboard(): Promise<CleanerDashboardResponse> {
  const response = await apiClient.get('/cleaner/dashboard');
  return response.data;
}

export async function getCleanerEarnings(
  params?: { period?: string },
): Promise<CleanerEarningsResponse> {
  const response = await apiClient.get('/cleaner/earnings', { params });
  return response.data;
}
