import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { AirportsModule } from '../airports/airports.module';
import { JobsModule } from '../jobs/jobs.module';
import { FlightRoutesController } from './flight-routes.controller';
import { FlightRoutesService } from './flight-routes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([FlightRoute]),
    AirportsModule,
    JobsModule,
  ],
  controllers: [FlightRoutesController],
  providers: [FlightRoutesService],
  exports: [FlightRoutesService],
})
export class FlightRoutesModule {}
