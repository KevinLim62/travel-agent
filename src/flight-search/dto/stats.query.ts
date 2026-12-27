import { IsDateString, IsOptional } from 'class-validator';

export class StatsQuery {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
