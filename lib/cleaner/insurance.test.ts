import { expect, test } from 'bun:test';
import { getCleanerInsuranceForm } from './insurance';

test('hydrates an existing own-policy insurance submission without dropping proof', () => {
  expect(
    getCleanerInsuranceForm({
      hasOwnInsurance: true,
      provider: 'Acme Insurance',
      policyNumberLast4: '1234',
      proofUrl: 'https://cdn.test/policy.jpg',
    }),
  ).toEqual({
    hasOwnInsurance: true,
    providerName: 'Acme Insurance',
    policyLast4: '1234',
    proofUrl: 'https://cdn.test/policy.jpg',
  });
});
