import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FlightSearchService } from '../flight-search/flight-search.service';
import type { FlightSearchJobData } from '../flight-search/flight-search.service';
import {
  FLIGHT_SEARCH_QUEUE,
  asFlightJobName,
  flightSearchWorkerOptions,
} from './flight-search.constants';
import { JobsService } from './jobs.service';

@Processor(FLIGHT_SEARCH_QUEUE, flightSearchWorkerOptions)
export class FlightSearchProcessor extends WorkerHost {
  constructor(
    private readonly jobs: JobsService,
    private readonly flightSearch: FlightSearchService,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const name = asFlightJobName(job.name);
    switch (name) {
      case 'flight-search-batch':
        await this.jobs.enqueueBatch({ respectIdleQueue: true });
        return;
      case 'flight-search':
        await this.flightSearch.execute(job.data as FlightSearchJobData);
        return;
      default: {
        const exhaustive: never = name;
        throw new Error(`Unknown job ${String(exhaustive)}`);
      }
    }
  }
}
