import { apiClient } from './client';

export interface ReferralDashboard {
  referral: {
    code: string;
    link: string;
    shareCount: number;
    signups: number;
    creditsEarnedCents: number;
    availableCreditCents: number;
    activeCredits: Array<{
      id: string;
      source: string;
      description: string;
      remainingAmountCents: number;
      expiresAt: string | null;
    }>;
  };
}

export async function getReferralDashboard(): Promise<ReferralDashboard> {
  const response = await apiClient.get('/referrals/me');
  return response.data;
}

export async function trackReferralShare(): Promise<void> {
  await apiClient.post('/referrals/share', {});
}
