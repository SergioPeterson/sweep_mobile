import { describe, expect, test } from 'bun:test';
import {
  buildPetInfo,
  createEmptyPropertyForm,
  parsePhotoUrls,
  validatePropertyForm,
} from './property';

describe('property profiles', () => {
  test('deduplicates trimmed photo URLs', () => {
    expect(parsePhotoUrls(' https://a.test/one.jpg\n\nhttps://a.test/one.jpg\nhttps://b.test/two.jpg ')).toEqual([
      'https://a.test/one.jpg',
      'https://b.test/two.jpg',
    ]);
  });

  test('builds normalized pet details from the mobile form', () => {
    const form = createEmptyPropertyForm();
    form.hasPets = true;
    form.pets = [{ type: 'dog', count: '2', names: 'Milo, Luna' }];
    form.stayLocation = 'crate';

    expect(buildPetInfo(form)).toEqual({
      pets: [{ type: 'dog', count: 2, names: ['Milo', 'Luna'] }],
      stayLocation: 'crate',
    });
  });

  test('validates the same backend limits before submission', () => {
    const form = createEmptyPropertyForm();
    form.street = '123 Main St';
    form.zip = '94103';
    expect(validatePropertyForm(form)).toBeNull();

    form.squareFeet = '199';
    expect(validatePropertyForm(form)).toContain('200');

    form.squareFeet = '1000';
    form.photoUrlsText = 'not-a-url';
    expect(validatePropertyForm(form)).toContain('http');
  });
});
