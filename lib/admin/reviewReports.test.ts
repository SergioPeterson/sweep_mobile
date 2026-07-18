import { expect, test } from 'bun:test';
import { parseAdminReviewReportsResponse } from './reviewReports';

test('admin review reports preserve customer and cleaner names nested in the review', () => {
  const reports = parseAdminReviewReportsResponse({
    reports: [
      {
        id: 'report-1',
        reason: 'spam',
        createdAt: '2026-07-17T00:00:00.000Z',
        status: 'pending',
        review: {
          id: 'review-1',
          rating: 2,
          text: 'Example review',
          isHidden: false,
          customerName: 'Casey Customer',
          cleanerName: 'Chris Cleaner',
        },
      },
    ],
  });

  expect(reports[0]?.review.customerName).toBe('Casey Customer');
  expect(reports[0]?.review.cleanerName).toBe('Chris Cleaner');
});
