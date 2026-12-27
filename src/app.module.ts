import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ApiKeyGuard } from './common/guards/api-key.guard';
import { redisConnectionFromUrl } from './common/utils/redis-connection';
import { validateEnv } from './config/env.schema';
import { DatabaseModule } from './database/database.module';
import { DestinationsModule } from './destinations/destinations.module';
import { AirportsModule } from './airports/airports.module';
import { FlightRoutesModule } from './flight-routes/flight-routes.module';
import { FlightSearchModule } from './flight-search/flight-search.module';
import { JobsModule } from './jobs/jobs.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisConnectionFromUrl(
          config.getOrThrow<string>('REDIS_URL'),
        ),
      }),
    }),
    DatabaseModule,
    DestinationsModule,
    AirportsModule,
    FlightSearchModule,
    JobsModule,
    FlightRoutesModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ApiKeyGuard,
    },
  ],
})
export class AppModule {}
