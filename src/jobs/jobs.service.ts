import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { FlightRoute } from '../database/entities/flight-route.entity';
import {
  applySearchCap,
  buildFlightSearchJobId,
  currentSlot,
  generateDateCombinations,
} from '../flight-search/date-matrix';
import {
  FLIGHT_SEARCH_BATCH_JOB,
  FLIGHT_SEARCH_JOB,
  FLIGHT_SEARCH_QUEUE,
} from './flight-search.constants';

export interface EnqueueResult {
  enqueued: number;
  skippedByCap: number;
  skippedAsDuplicate: number;
  skippedBecauseBusy: boolean;
}

export interface FlightSearchBatchJobData {
  trigger: 'schedule' | 'manual';
}

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectQueue(FLIGHT_SEARCH_QUEUE)
    private readonly queue: Queue,
    @InjectRepository(FlightRoute)
    private readonly routes: Repository<FlightRoute>,
    private readonly config: ConfigService,
  ) {}

  async registerSchedule(): Promise<void> {
    const timeZone = this.config.getOrThrow<string>('SEARCH_TIMEZONE');
    await this.queue.upsertJobScheduler(
      'flight-search-twice-daily',
      { pattern: '0 8,20 * * *', tz: timeZone },
      {
        name: FLIGHT_SEARCH_BATCH_JOB,
        data: { trigger: 'schedule' } satisfies FlightSearchBatchJobData,
        opts: {
          attempts: 1,
          removeOnComplete: { age: 7 * 24 * 60 * 60, count: 50 },
          removeOnFail: false,
        },
      },
    );
  }

  async enqueueBatch(options: {
    respectIdleQueue: boolean;
  }): Promise<EnqueueResult> {
    const inFlight = await this.countInFlightSearches();
    if (options.respectIdleQueue && inFlight > 0) {
      this.logger.warn(
        'Skipping flight search batch because earlier searches are still queued',
      );
      return {
        enqueued: 0,
        skippedByCap: 0,
        skippedAsDuplicate: 0,
        skippedBecauseBusy: true,
      };
    }

    const routes = await this.routes.find({
      where: { isActive: true },
      order: { priority: 'DESC', id: 'ASC' },
    });
    return this.enqueueRoutes(routes, 0);
  }

  async enqueueRoute(routeId: string): Promise<EnqueueResult> {
    const route = await this.routes.findOne({ where: { id: routeId } });
    if (!route) {
      throw new NotFoundException(`Flight route ${routeId} not found`);
    }
    if (!route.isActive) {
      throw new ConflictException('Flight route is not active');
    }
    const inFlight = await this.countInFlightSearches();
    return this.enqueueRoutes([route], inFlight);
  }

  private async enqueueRoutes(
    routes: FlightRoute[],
    inFlight: number,
  ): Promise<EnqueueResult> {
    const now = new Date();
    const timeZone = this.config.getOrThrow<string>('SEARCH_TIMEZONE');
    const maxSearches = this.config.getOrThrow<number>('MAX_SEARCHES_PER_RUN');
    const budget = Math.max(0, maxSearches - inFlight);
    const capped = applySearchCap(
      routes.map((route) => ({
        routeId: route.id,
        priority: route.priority,
        combinations: generateDateCombinations(route, now, timeZone),
      })),
      budget,
    );
    const slot = currentSlot(now, timeZone);
    let enqueued = 0;
    let skippedByCap = 0;
    let skippedAsDuplicate = 0;

    for (const route of capped) {
      skippedByCap += route.combinations.length - route.selected.length;
      for (const combination of route.selected) {
        const jobId = buildFlightSearchJobId({
          routeId: route.routeId,
          departureDate: combination.departureDate,
          returnDate: combination.returnDate,
          slotDate: slot.slotDate,
          slotHour: slot.slotHour,
        });
        const existing = await this.queue.getJob(jobId);
        if (existing) {
          skippedAsDuplicate += 1;
          continue;
        }
        await this.queue.add(
          FLIGHT_SEARCH_JOB,
          {
            routeId: route.routeId,
            departureDate: combination.departureDate,
            returnDate: combination.returnDate,
          },
          {
            jobId,
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: { age: 12 * 60 * 60, count: 5000 },
            removeOnFail: false,
          },
        );
        enqueued += 1;
      }
    }

    return {
      enqueued,
      skippedByCap,
      skippedAsDuplicate,
      skippedBecauseBusy: false,
    };
  }

  private async countInFlightSearches(): Promise<number> {
    const jobs = await this.queue.getJobs(
      ['waiting', 'active', 'delayed', 'paused'],
      0,
      5000,
      true,
    );
    return jobs.filter((job) => job.name === FLIGHT_SEARCH_JOB).length;
  }
}
