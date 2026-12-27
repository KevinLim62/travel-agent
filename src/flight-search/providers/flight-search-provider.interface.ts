import { TravelClass, TripType } from '../../database/enums';
import { NormalizedSearch } from '../serpapi-normalizer';

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  travelClass: TravelClass;
  adults: number;
  currency: string;
  maxStops: number | null;
}

export interface FlightSearchProvider {
  searchFlights(params: FlightSearchParams): Promise<NormalizedSearch>;
}

export const FLIGHT_SEARCH_PROVIDER = 'FLIGHT_SEARCH_PROVIDER';
