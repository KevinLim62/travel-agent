import {
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';

export class UpdateAirportDto {
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{3}$/)
  iataCode?: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  city?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  countryCode?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  destinationId?: string | null;
}
