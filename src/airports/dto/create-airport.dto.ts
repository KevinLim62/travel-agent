import { IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class CreateAirportDto {
  @IsString()
  @Matches(/^[A-Za-z]{3}$/)
  iataCode: string;

  @IsString()
  @Length(1, 200)
  name: string;

  @IsString()
  @Length(1, 200)
  city: string;

  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  countryCode: string;

  @IsOptional()
  @IsUUID()
  destinationId?: string;
}
