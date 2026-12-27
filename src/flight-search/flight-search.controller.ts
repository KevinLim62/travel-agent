import { Controller, Get, Query } from '@nestjs/common';
import { ListExecutionsQuery } from './dto/list-executions.query';
import { ListPricesQuery } from './dto/list-prices.query';
import { StatsQuery } from './dto/stats.query';
import { FlightSearchService } from './flight-search.service';

@Controller('flight-search')
export class FlightSearchController {
  constructor(private readonly flightSearch: FlightSearchService) {}

  @Get('executions')
  executions(@Query() query: ListExecutionsQuery) {
    return this.flightSearch.listExecutions(query);
  }

  @Get('prices')
  prices(@Query() query: ListPricesQuery) {
    return this.flightSearch.listPrices(query);
  }

  @Get('stats')
  stats(@Query() query: StatsQuery) {
    return this.flightSearch.stats(query);
  }
}
