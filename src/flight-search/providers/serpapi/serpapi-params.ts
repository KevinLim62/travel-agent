import { TravelClass, TripType } from '../../../database/enums';

export function toSerpApiTripType(tripType: TripType): number {
  switch (tripType) {
    case 'round_trip':
      return 1;
    case 'one_way':
      return 2;
    default: {
      const exhaustive: never = tripType;
      return exhaustive;
    }
  }
}

export function toSerpApiTravelClass(travelClass: TravelClass): number {
  switch (travelClass) {
    case 'economy':
      return 1;
    case 'premium_economy':
      return 2;
    case 'business':
      return 3;
    case 'first':
      return 4;
    default: {
      const exhaustive: never = travelClass;
      return exhaustive;
    }
  }
}

/**
 * Route maxStops is the maximum number of stops the traveler will accept.
 * SerpApi uses a different enum: 0 any, 1 nonstop, 2 one stop or fewer, 3 two or fewer.
 */
export function toSerpApiStops(maxStops: number | null): number {
  if (maxStops === null) {
    return 0;
  }
  switch (maxStops) {
    case 0:
      return 1;
    case 1:
      return 2;
    case 2:
      return 3;
    default:
      throw new Error(`Unsupported maxStops ${maxStops}`);
  }
}
