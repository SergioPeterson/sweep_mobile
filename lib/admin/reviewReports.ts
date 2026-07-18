import type { AdminReviewReport } from '../api/admin';

export function parseAdminReviewReportsResponse(
  data: { reports: AdminReviewReport[] } | AdminReviewReport[],
): AdminReviewReport[] {
  return Array.isArray(data) ? data : data.reports;
}
