export interface CleanerInsuranceRecord {
  hasOwnInsurance: boolean;
  provider: string | null;
  policyNumberLast4: string | null;
  proofUrl: string | null;
}

export function getCleanerInsuranceForm(record?: CleanerInsuranceRecord) {
  return {
    hasOwnInsurance: record?.hasOwnInsurance ?? false,
    providerName: record?.provider ?? '',
    policyLast4: record?.policyNumberLast4 ?? '',
    proofUrl: record?.proofUrl ?? '',
  };
}
