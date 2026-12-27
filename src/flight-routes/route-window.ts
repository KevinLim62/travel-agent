import { BadRequestException } from '@nestjs/common';

export interface RouteWindowInput {
  originAirportId: string;
  destinationAirportId: string;
  minTripDuration: number;
  maxTripDuration: number;
  durationStepDays: number;
  horizonStartMonths: number;
  horizonEndMonths: number;
  departureIntervalDays: number;
  maxStops: number | null;
}

export function assertRouteWindow(input: RouteWindowInput): void {
  if (input.originAirportId === input.destinationAirportId) {
    throw new BadRequestException(
      'Origin and destination airports must differ',
    );
  }
  if (input.maxTripDuration < input.minTripDuration) {
    throw new BadRequestException(
      'maxTripDuration must be greater than or equal to minTripDuration',
    );
  }
  if (input.horizonEndMonths <= input.horizonStartMonths) {
    throw new BadRequestException(
      'horizonEndMonths must be greater than horizonStartMonths',
    );
  }
  if (
    input.maxStops !== null &&
    input.maxStops !== 0 &&
    input.maxStops !== 1 &&
    input.maxStops !== 2
  ) {
    throw new BadRequestException('maxStops must be 0, 1, 2, or null');
  }
  if (input.durationStepDays <= 0 || input.departureIntervalDays <= 0) {
    throw new BadRequestException(
      'Duration step and departure interval must be positive',
    );
  }
}
