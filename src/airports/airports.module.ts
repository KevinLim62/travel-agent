import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Airport } from '../database/entities/airport.entity';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { DestinationsModule } from '../destinations/destinations.module';
import { AirportsController } from './airports.controller';
import { AirportsService } from './airports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Airport, FlightRoute]),
    DestinationsModule,
  ],
  controllers: [AirportsController],
  providers: [AirportsService],
  exports: [AirportsService],
})
export class AirportsModule {}
