import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { FLIGHT_SEARCH_QUEUE } from '../jobs/flight-search.constants';
import { HealthController } from './health.controller';

@Module({
  imports: [BullModule.registerQueue({ name: FLIGHT_SEARCH_QUEUE })],
  controllers: [HealthController],
})
export class HealthModule {}
