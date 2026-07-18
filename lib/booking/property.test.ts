import { describe, expect, test } from 'bun:test';
import {
  buildPetInfo,
  buildBookingPropertyDetails,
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

  test('builds the complete property snapshot used by hold and confirmation', () => {
    const form = createEmptyPropertyForm();
    form.label = 'Home';
    form.propertyType = 'house';
    form.bedrooms = '3';
    form.bathrooms = '2';
    form.parkingInfo = 'Driveway';
    form.photoUrlsText = 'https://a.test/home.jpg';

    expect(buildBookingPropertyDetails(form)).toMatchObject({
      bedrooms: 3,
      bathrooms: 2,
      propertyLabel: 'Home',
      propertyType: 'house',
      parkingInfo: 'Driveway',
      photoUrls: ['https://a.test/home.jpg'],
    });
  });
});
