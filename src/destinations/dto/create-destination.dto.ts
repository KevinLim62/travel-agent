import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class CreateDestinationDto {
  @IsString()
  @Length(1, 200)
  name: string;

  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  countryCode: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
