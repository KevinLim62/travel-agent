import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { FlightSearchModule } from '../flight-search/flight-search.module';
import { FLIGHT_SEARCH_QUEUE } from './flight-search.constants';
import { JobsController } from './jobs.controller';
import { FlightSearchProcessor } from './jobs.processor';
import { JobsScheduler } from './jobs.scheduler';
import { JobsService } from './jobs.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: FLIGHT_SEARCH_QUEUE }),
    TypeOrmModule.forFeature([FlightRoute]),
    FlightSearchModule,
  ],
  controllers: [JobsController],
  providers: [JobsService, JobsScheduler, FlightSearchProcessor],
  exports: [JobsService],
})
export class JobsModule {}
