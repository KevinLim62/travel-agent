import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import {
  parseDatabaseSslFlag,
  postgresUrlWithSsl,
} from '../common/utils/postgres-connection';
import { Airport } from './entities/airport.entity';
import { Destination } from './entities/destination.entity';
import { FlightPriceRecord } from './entities/flight-price-record.entity';
import { FlightRoute } from './entities/flight-route.entity';
import { FlightSearchExecution } from './entities/flight-search-execution.entity';
import { FlightSearchPayload } from './entities/flight-search-payload.entity';
import { InitSchema1734000000000 } from './migrations/1734000000000-init-schema';
import { SeedInitialRoutes1734000000001 } from './migrations/1734000000001-seed-initial-routes';

loadEnv();

export const databaseEntities = [
  Destination,
  Airport,
  FlightRoute,
  FlightSearchExecution,
  FlightSearchPayload,
  FlightPriceRecord,
];

export const databaseMigrations = [
  InitSchema1734000000000,
  SeedInitialRoutes1734000000001,
];

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL
    ? postgresUrlWithSsl(
        process.env.DATABASE_URL,
        parseDatabaseSslFlag(process.env.DATABASE_SSL),
      )
    : undefined,
  entities: databaseEntities,
  migrations: databaseMigrations,
});
