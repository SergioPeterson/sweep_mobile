export type PropertyType = 'apartment' | 'house' | 'office' | 'airbnb';
export type PropertyPetType = 'dog' | 'cat' | 'bird' | 'other';
export type PropertyPetStayLocation = 'yard' | 'crate' | 'roaming_free' | 'not_home';
export type CleaningRoomKey = 'kitchen' | 'bathrooms' | 'bedrooms' | 'living_areas' | 'other';
export type CleaningPriority = 'skip' | 'standard' | 'priority';

export interface PropertyPet {
  type: PropertyPetType;
  count: number;
  names?: string[];
}

export interface PropertyPetInfo {
  pets: PropertyPet[];
  behaviorNotes?: string;
  stayLocation?: PropertyPetStayLocation;
  allergyNotes?: string;
}

export interface CleaningChecklist {
  version: 1;
  rooms: Array<{ roomKey: CleaningRoomKey; priority: CleaningPriority }>;
}

export interface PropertyPetDraft {
  type: PropertyPetType;
  count: string;
  names: string;
}

export interface PropertyFormState {
  id: string | null;
  label: string;
  propertyType: PropertyType | '';
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  bedrooms: string;
  bathrooms: string;
  squareFeet: string;
  accessInstructions: string;
  parkingInfo: string;
  specialInstructions: string;
  photoUrlsText: string;
  hasPets: boolean;
  pets: PropertyPetDraft[];
  behaviorNotes: string;
  stayLocation: PropertyPetStayLocation | '';
  allergyNotes: string;
  cleaningChecklist: CleaningChecklist;
  isDefault: boolean;
}

export const PROPERTY_TYPE_OPTIONS: Array<{ value: PropertyType; label: string }> = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'house', label: 'House' },
  { value: 'office', label: 'Office' },
  { value: 'airbnb', label: 'Airbnb' },
];

export const PROPERTY_PET_TYPE_OPTIONS: Array<{ value: PropertyPetType; label: string }> = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'other', label: 'Other' },
];

export const PROPERTY_PET_STAY_OPTIONS: Array<{
  value: PropertyPetStayLocation;
  label: string;
}> = [
  { value: 'yard', label: 'In the yard' },
  { value: 'crate', label: 'In a crate' },
  { value: 'roaming_free', label: 'Roaming free' },
  { value: 'not_home', label: 'Not home' },
];

export const CLEANING_ROOM_OPTIONS: Array<{ value: CleaningRoomKey; label: string }> = [
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'bathrooms', label: 'Bathrooms' },
  { value: 'bedrooms', label: 'Bedrooms' },
  { value: 'living_areas', label: 'Living areas' },
  { value: 'other', label: 'Other' },
];

export function buildDefaultCleaningChecklist(): CleaningChecklist {
  return {
    version: 1,
    rooms: CLEANING_ROOM_OPTIONS.map((room) => ({
      roomKey: room.value,
      priority: 'standard',
    })),
  };
}

export function createEmptyPropertyForm(): PropertyFormState {
  return {
    id: null,
    label: '',
    propertyType: '',
    street: '',
    unit: '',
    city: 'San Francisco',
    state: 'CA',
    zip: '',
    bedrooms: '1',
    bathrooms: '1',
    squareFeet: '',
    accessInstructions: '',
    parkingInfo: '',
    specialInstructions: '',
    photoUrlsText: '',
    hasPets: false,
    pets: [{ type: 'dog', count: '1', names: '' }],
    behaviorNotes: '',
    stayLocation: '',
    allergyNotes: '',
    cleaningChecklist: buildDefaultCleaningChecklist(),
    isDefault: false,
  };
}

export function parsePhotoUrls(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  );
}

export function buildPetInfo(state: PropertyFormState): PropertyPetInfo | null {
  if (!state.hasPets) return null;

  const pets = state.pets
    .map((pet) => ({
      type: pet.type,
      count: Number(pet.count),
      names: pet.names
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
    }))
    .filter((pet) => Number.isInteger(pet.count) && pet.count > 0)
    .map((pet) => ({
      type: pet.type,
      count: pet.count,
      ...(pet.names.length ? { names: pet.names } : {}),
    }));

  if (!pets.length) return null;

  return {
    pets,
    ...(state.behaviorNotes.trim() ? { behaviorNotes: state.behaviorNotes.trim() } : {}),
    ...(state.stayLocation ? { stayLocation: state.stayLocation } : {}),
    ...(state.allergyNotes.trim() ? { allergyNotes: state.allergyNotes.trim() } : {}),
  };
}

export function validatePropertyForm(state: PropertyFormState): string | null {
  if (!state.street.trim() || !state.city.trim() || !state.state.trim() || !state.zip.trim()) {
    return 'Add a complete street address before saving.';
  }

  const bedrooms = Number(state.bedrooms);
  const bathrooms = Number(state.bathrooms);
  if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 6) {
    return 'Bedrooms must be a whole number from 0 to 6.';
  }
  if (!Number.isInteger(bathrooms) || bathrooms < 1 || bathrooms > 5) {
    return 'Bathrooms must be a whole number from 1 to 5.';
  }

  if (state.squareFeet.trim()) {
    const squareFeet = Number(state.squareFeet);
    if (!Number.isInteger(squareFeet) || squareFeet < 200 || squareFeet > 20_000) {
      return 'Square footage must be a whole number from 200 to 20,000.';
    }
  }

  const photoUrls = parsePhotoUrls(state.photoUrlsText);
  if (photoUrls.length > 6) return 'Add no more than 6 property photos.';
  if (photoUrls.some((url) => !/^https?:\/\//i.test(url))) {
    return 'Property photo links must start with http:// or https://.';
  }

  if (state.hasPets) {
    if (!state.pets.length || state.pets.length > 4) return 'Add between 1 and 4 pet types.';
    if (state.pets.some((pet) => {
      const count = Number(pet.count);
      return !Number.isInteger(count) || count < 1 || count > 20;
    })) {
      return 'Each pet count must be a whole number from 1 to 20.';
    }
  }

  return null;
}

export function buildBookingPropertyDetails(state: PropertyFormState) {
  return {
    bedrooms: Number(state.bedrooms),
    bathrooms: Number(state.bathrooms),
    squareFeet: state.squareFeet.trim() ? Number(state.squareFeet) : undefined,
    accessInstructions: state.accessInstructions.trim() || undefined,
    parkingInfo: state.parkingInfo.trim() || undefined,
    specialInstructions: state.specialInstructions.trim() || undefined,
    cleaningChecklist: state.cleaningChecklist,
    propertyLabel: state.label.trim() || undefined,
    propertyType: state.propertyType || undefined,
    photoUrls: parsePhotoUrls(state.photoUrlsText),
    petInfo: buildPetInfo(state),
  };
}
