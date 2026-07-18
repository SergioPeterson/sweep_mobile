import { apiClient } from './client';
import type { VerificationStatus } from './cleaners';
import { parseAdminReviewReportsResponse } from '../admin/reviewReports';

export interface AdminDashboardStats {
  totalUsers: number;
  totalCleaners: number;
  activeCleaners: number;
  totalBookings: number;
  bookingsToday: number;
  bookingsThisWeek: number;
  gmv: number;
  platformRevenue: number;
  averageBookingValue: number;
  openDisputes: number;
  newUsersThisMonth: number;
  newCleanersThisMonth: number;
  pendingBackgroundChecks: number;
  backgroundApprovalRate: number;
  averageBackgroundCheckHours: number;
  pendingInsuranceReviews: number;
  cleanerCancellationsLast30Days: number;
  cleanersNeedingCancellationReview: number;
}

export interface AdminRecentBooking {
  id: string;
  customer: string;
  cleaner: string;
  date: string;
  total: number;
  status: string;
}

export interface AdminBookingTransition {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  actor: string;
  reason: string;
  metadata: unknown;
  createdAt: string;
}

export interface AdminDashboardResponse {
  stats: AdminDashboardStats;
  recentBookings: AdminRecentBooking[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'cleaner' | 'admin';
  joinedAt: string;
  bookings: number;
  status: 'active' | 'suspended' | 'deleted';
  backgroundCheckStatus: VerificationStatus | null;
  backgroundCheckVerified: boolean;
  backgroundCheckSubmittedAt: string | null;
  backgroundCheckProvider: string | null;
  insuranceStatus: VerificationStatus | null;
  insuranceVerified: boolean;
  hasOwnInsurance: boolean;
  insuranceProvider: string | null;
  insuranceSubmittedAt: string | null;
}

export interface AdminDispute {
  id: string;
  bookingId: string | null;
  customer: string;
  cleaner: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  total: number;
}

export type ReviewReportStatus = 'pending' | 'dismissed' | 'hidden';

export interface AdminReviewReport {
  id: string;
  reason: string;
  createdAt: string;
  status: ReviewReportStatus;
  review: {
    id: string;
    rating: number;
    text: string | null;
    isHidden: boolean;
    cleanerName: string;
    customerName: string;
  };
}

export interface AdminPayout {
  id: string;
  bookingId: string | null;
  cleanerId: string;
  cleanerName: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';
  failureReason: string | null;
  retryCount: number;
  stripeTransferId: string | null;
  scheduledAt: string;
  processedAt: string | null;
  createdAt: string;
}

export async function getAdminDashboard(): Promise<AdminDashboardResponse> {
  const response = await apiClient.get('/admin/dashboard');
  return response.data;
}

export async function getAdminBookingHistory(
  bookingId: string,
): Promise<AdminBookingTransition[]> {
  const response = await apiClient.get(`/admin/bookings/${bookingId}/history`);
  return response.data.transitions;
}

export async function getAdminUsers(params?: {
  role?: string;
  search?: string;
}): Promise<AdminUser[]> {
  const response = await apiClient.get('/admin/users', { params });
  return response.data.users ?? response.data;
}

export async function suspendUser(userId: string): Promise<void> {
  await apiClient.post(`/admin/users/${userId}/suspend`);
}

export async function updateCleanerBackgroundCheckStatus(
  cleanerId: string,
  status: VerificationStatus,
): Promise<void> {
  await apiClient.post(`/admin/cleaners/${cleanerId}/background-check`, { status });
}

export async function updateCleanerInsuranceStatus(
  cleanerId: string,
  status: VerificationStatus,
): Promise<void> {
  await apiClient.post(`/admin/cleaners/${cleanerId}/insurance`, { status });
}

export async function getAdminDisputes(params?: {
  status?: string;
}): Promise<AdminDispute[]> {
  const response = await apiClient.get('/admin/disputes', { params });
  return response.data.disputes ?? response.data;
}

export async function resolveDispute(
  disputeId: string,
  resolution: string,
  notes?: string,
): Promise<void> {
  await apiClient.post(`/admin/disputes/${disputeId}/resolve`, { resolution, notes });
}

export async function getAdminReviewReports(params?: {
  status?: ReviewReportStatus;
}): Promise<AdminReviewReport[]> {
  const response = await apiClient.get('/admin/review-reports', { params });
  return parseAdminReviewReportsResponse(response.data);
}

export async function resolveAdminReviewReport(
  reportId: string,
  resolution: 'hide' | 'dismiss',
): Promise<void> {
  await apiClient.post(`/admin/review-reports/${reportId}/resolve`, {
    resolution,
  });
}

export async function getAdminPayouts(params?: {
  status?: string;
}): Promise<AdminPayout[]> {
  const response = await apiClient.get('/admin/payouts', { params });
  return response.data.payouts ?? response.data;
}

export async function retryPayout(payoutId: string): Promise<void> {
  await apiClient.post(`/admin/payouts/${payoutId}/retry`);
}
