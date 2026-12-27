import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlightPriceRecord } from '../database/entities/flight-price-record.entity';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { FlightSearchExecution } from '../database/entities/flight-search-execution.entity';
import { FlightSearchPayload } from '../database/entities/flight-search-payload.entity';
import { FlightSearchController } from './flight-search.controller';
import { FlightSearchService } from './flight-search.service';
import { FLIGHT_SEARCH_PROVIDER } from './providers/flight-search-provider.interface';
import { SerpApiFlightProvider } from './providers/serpapi/serpapi-flight.provider';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FlightRoute,
      FlightSearchExecution,
      FlightSearchPayload,
      FlightPriceRecord,
    ]),
  ],
  controllers: [FlightSearchController],
  providers: [
    FlightSearchService,
    SerpApiFlightProvider,
    {
      provide: FLIGHT_SEARCH_PROVIDER,
      useExisting: SerpApiFlightProvider,
    },
  ],
  exports: [FlightSearchService],
})
export class FlightSearchModule {}
