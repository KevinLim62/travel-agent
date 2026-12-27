import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { TRAVEL_CLASSES, TRIP_TYPES } from '../../database/enums';
import type { TravelClass, TripType } from '../../database/enums';

export class CreateFlightRouteDto {
  @IsUUID()
  originAirportId: string;

  @IsUUID()
  destinationAirportId: string;

  @IsIn(TRIP_TYPES)
  tripType: TripType;

  @IsIn(TRAVEL_CLASSES)
  travelClass: TravelClass;

  @IsString()
  @Length(3, 3)
  currency: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9)
  adults?: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @IsIn([0, 1, 2])
  maxStops?: number | null;

  @IsInt()
  @Min(1)
  @Max(90)
  minTripDuration: number;

  @IsInt()
  @Min(1)
  @Max(90)
  maxTripDuration: number;

  @IsInt()
  @Min(1)
  @Max(30)
  durationStepDays: number;

  @IsInt()
  @Min(0)
  @Max(24)
  horizonStartMonths: number;

  @IsInt()
  @Min(1)
  @Max(36)
  horizonEndMonths: number;

  @IsInt()
  @Min(1)
  @Max(31)
  departureIntervalDays: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  priority?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
