import { ConflictException, Controller, Post } from '@nestjs/common';
import { JobsService } from './jobs.service';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Post('flight-search/run')
  async runBatch() {
    const result = await this.jobs.enqueueBatch({ respectIdleQueue: true });
    if (result.skippedBecauseBusy) {
      throw new ConflictException('A flight search batch is still running');
    }
    return result;
  }
}
