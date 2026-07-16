import type { SearchCleanersParams } from '../api/cleaners';
import { dollarsToCents } from './onboarding';

export interface CustomerCleanerSearchFilterValues {
  lat: number;
  lng: number;
  date: string;
  duration: number;
  sortBy: 'distance' | 'rating' | 'price';
  maxRateDollars: number;
  minRating: number;
  selectedServices: string[];
}

export function buildCustomerCleanerSearchParams({
  lat,
  lng,
  date,
  duration,
  sortBy,
  maxRateDollars,
  minRating,
  selectedServices,
}: CustomerCleanerSearchFilterValues): SearchCleanersParams {
  return {
    lat,
    lng,
    date,
    duration,
    sortBy,
    maxRate: maxRateDollars < 150 ? dollarsToCents(maxRateDollars) : undefined,
    minRating: minRating > 0 ? minRating : undefined,
    services: selectedServices.length > 0 ? selectedServices : undefined,
    limit: 20,
  };
}
