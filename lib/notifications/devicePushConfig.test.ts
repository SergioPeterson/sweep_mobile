import { describe, expect, it } from 'bun:test';
import { resolveExpoProjectId } from './devicePushConfig';

describe('native push configuration', () => {
  it('prefers the EAS project id and falls back to Expo extra config', () => {
    expect(resolveExpoProjectId({ easProjectId: ' eas-id ', extraProjectId: 'extra-id' })).toBe('eas-id');
    expect(resolveExpoProjectId({ extraProjectId: ' extra-id ' })).toBe('extra-id');
    expect(resolveExpoProjectId({})).toBeUndefined();
  });
});
