import { apiClient } from './client';
import type {
  CleaningChecklist,
  PropertyPetInfo,
  PropertyType,
} from '@/lib/booking/property';

export interface UserAddress {
  id: string;
  userId: string;
  label?: string;
  propertyType?: PropertyType;
  street: string;
  unit?: string;
  city: string;
  state: string;
  zip: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  accessInstructions?: string;
  parkingInfo?: string;
  specialInstructions?: string;
  cleaningChecklist?: CleaningChecklist | null;
  photoUrls?: string[] | null;
  petInfo?: PropertyPetInfo | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AddressInput {
  label?: string;
  propertyType?: PropertyType;
  street: string;
  unit?: string;
  city: string;
  state: string;
  zip: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  accessInstructions?: string;
  parkingInfo?: string;
  specialInstructions?: string;
  cleaningChecklist?: CleaningChecklist | null;
  photoUrls?: string[] | null;
  petInfo?: PropertyPetInfo | null;
  isDefault?: boolean;
}

export async function getAddresses(): Promise<UserAddress[]> {
  const response = await apiClient.get('/me/addresses');
  return response.data.addresses;
}

export async function createAddress(params: AddressInput): Promise<UserAddress> {
  const response = await apiClient.post('/me/addresses', params);
  return response.data.address;
}

export async function updateAddress(
  id: string,
  params: Partial<AddressInput>,
): Promise<UserAddress> {
  const response = await apiClient.patch(`/me/addresses/${id}`, params);
  return response.data.address;
}

export async function deleteAddress(id: string): Promise<void> {
  await apiClient.delete(`/me/addresses/${id}`);
}
