import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobsService } from './jobs.service';

@Injectable()
export class JobsScheduler implements OnModuleInit {
  constructor(private readonly jobs: JobsService) {}

  async onModuleInit(): Promise<void> {
    await this.jobs.registerSchedule();
  }
}
