import { describe, expect, it } from 'bun:test';
import { getProfilePhotoExtension } from './profilePhoto';

describe('profile photo helpers', () => {
  it('uses the selected extension and defaults to jpg', () => {
    expect(getProfilePhotoExtension('avatar.WEBP')).toBe('webp');
    expect(getProfilePhotoExtension(null)).toBe('jpg');
  });
});
