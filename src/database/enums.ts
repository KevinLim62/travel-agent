export const TRIP_TYPES = ['one_way', 'round_trip'] as const;
export type TripType = (typeof TRIP_TYPES)[number];

export const TRAVEL_CLASSES = [
  'economy',
  'premium_economy',
  'business',
  'first',
] as const;
export type TravelClass = (typeof TRAVEL_CLASSES)[number];

export const EXECUTION_STATUSES = ['success', 'failed', 'empty'] as const;
export type ExecutionStatus = (typeof EXECUTION_STATUSES)[number];

export const FLIGHT_SEARCH_PROVIDER_NAME = 'serpapi';
