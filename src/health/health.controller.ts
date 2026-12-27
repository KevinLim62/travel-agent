import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { DataSource } from 'typeorm';
import { Queue } from 'bullmq';
import { Public } from '../common/decorators/public.decorator';
import { FLIGHT_SEARCH_QUEUE } from '../jobs/flight-search.constants';

@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    @InjectQueue(FLIGHT_SEARCH_QUEUE)
    private readonly queue: Queue,
  ) {}

  @Get()
  @Public()
  async check() {
    const checks = { postgres: 'up', redis: 'up' };

    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      checks.postgres = 'down';
    }

    try {
      const client = await this.queue.client;
      await client.info();
    } catch {
      checks.redis = 'down';
    }

    if (checks.postgres !== 'up' || checks.redis !== 'up') {
      throw new ServiceUnavailableException({ status: 'error', ...checks });
    }

    return { status: 'ok', ...checks };
  }
}
