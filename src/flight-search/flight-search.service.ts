import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UnrecoverableError } from 'bullmq';
import { DataSource, Repository } from 'typeorm';
import { FLIGHT_SEARCH_PROVIDER_NAME } from '../database/enums';
import type { ExecutionStatus } from '../database/enums';
import { FlightPriceRecord } from '../database/entities/flight-price-record.entity';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { FlightSearchExecution } from '../database/entities/flight-search-execution.entity';
import { FlightSearchPayload } from '../database/entities/flight-search-payload.entity';
import { ListExecutionsQuery } from './dto/list-executions.query';
import { ListPricesQuery } from './dto/list-prices.query';
import { StatsQuery } from './dto/stats.query';
import { FLIGHT_SEARCH_PROVIDER } from './providers/flight-search-provider.interface';
import type { FlightSearchProvider } from './providers/flight-search-provider.interface';
import { buildGoogleFlightsSearchUrl } from './search-url';
import type { NormalizedSearch } from './serpapi-normalizer';

export interface FlightSearchJobData {
  routeId: string;
  departureDate: string;
  returnDate: string | null;
}

export interface SearchStats {
  from: string;
  to: string;
  total: number;
  byStatus: Record<ExecutionStatus, number>;
  averageDurationMs: number | null;
  providerCalls: number;
}

@Injectable()
export class FlightSearchService {
  private readonly logger = new Logger(FlightSearchService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(FlightRoute)
    private readonly routes: Repository<FlightRoute>,
    @InjectRepository(FlightSearchExecution)
    private readonly executions: Repository<FlightSearchExecution>,
    @InjectRepository(FlightPriceRecord)
    private readonly prices: Repository<FlightPriceRecord>,
    @Inject(FLIGHT_SEARCH_PROVIDER)
    private readonly provider: FlightSearchProvider,
  ) {}

  async execute(data: FlightSearchJobData): Promise<void> {
    if (!data.routeId || !data.departureDate) {
      throw new UnrecoverableError(
        'Flight search job is missing route or departure date',
      );
    }

    const route = await this.routes.findOne({
      where: { id: data.routeId },
      relations: { originAirport: true, destinationAirport: true },
    });
    if (!route) {
      throw new UnrecoverableError(
        `Flight route ${data.routeId} no longer exists`,
      );
    }
    if (!route.isActive) {
      this.logger.warn(`Skipping inactive route ${route.id}`);
      return;
    }
    if (route.tripType === 'round_trip' && !data.returnDate) {
      throw new UnrecoverableError(
        'Round-trip search is missing a return date',
      );
    }

    const returnDate = route.tripType === 'one_way' ? null : data.returnDate;
    const started = Date.now();
    let outcome: NormalizedSearch;
    try {
      outcome = await this.provider.searchFlights({
        origin: route.originAirport.iataCode,
        destination: route.destinationAirport.iataCode,
        departureDate: data.departureDate,
        returnDate,
        tripType: route.tripType,
        travelClass: route.travelClass,
        adults: route.adults,
        currency: route.currency,
        maxStops: route.maxStops,
      });
    } catch (error) {
      outcome = {
        status: 'failed',
        message:
          error instanceof Error ? error.message : 'Flight search failed',
        providerSearchId: null,
        raw: null,
      };
    }
    const durationMs = Date.now() - started;
    const searchedAt = new Date();
    const searchUrl = buildGoogleFlightsSearchUrl({
      origin: route.originAirport.iataCode,
      destination: route.destinationAirport.iataCode,
      departureDate: data.departureDate,
      returnDate,
      currency: route.currency,
    });

    await this.persist({
      route,
      departureDate: data.departureDate,
      returnDate,
      searchedAt,
      durationMs,
      searchUrl,
      outcome,
    });

    if (outcome.status === 'failed') {
      throw new Error(outcome.message);
    }
  }

  async listExecutions(
    query: ListExecutionsQuery,
  ): Promise<FlightSearchExecution[]> {
    const qb = this.executions
      .createQueryBuilder('execution')
      .orderBy('execution.searchedAt', 'DESC')
      .take(query.limit ?? 100);

    if (query.routeId) {
      qb.andWhere('execution.routeId = :routeId', { routeId: query.routeId });
    }
    if (query.departureDate) {
      qb.andWhere('execution.departureDate = :departureDate', {
        departureDate: query.departureDate.slice(0, 10),
      });
    }
    if (query.status) {
      qb.andWhere('execution.status = :status', { status: query.status });
    }
    const range = parseRange(query.from, query.to);
    if (range) {
      qb.andWhere(
        'execution.searchedAt >= :from AND execution.searchedAt <= :to',
        range,
      );
    }
    return qb.getMany();
  }

  async listPrices(query: ListPricesQuery): Promise<FlightPriceRecord[]> {
    const qb = this.prices
      .createQueryBuilder('price')
      .orderBy('price.recordedAt', 'DESC')
      .take(query.limit ?? 100);

    if (query.routeId) {
      qb.andWhere('price.routeId = :routeId', { routeId: query.routeId });
    }
    if (query.departureDate) {
      qb.andWhere('price.departureDate = :departureDate', {
        departureDate: query.departureDate.slice(0, 10),
      });
    }
    if (query.returnDate) {
      qb.andWhere('price.returnDate = :returnDate', {
        returnDate: query.returnDate.slice(0, 10),
      });
    }
    const range = parseRange(query.from, query.to);
    if (range) {
      qb.andWhere(
        'price.recordedAt >= :from AND price.recordedAt <= :to',
        range,
      );
    }
    return qb.getMany();
  }

  async stats(query: StatsQuery): Promise<SearchStats> {
    const range = parseRange(query.from, query.to) ?? defaultRange();
    const rows = await this.executions
      .createQueryBuilder('execution')
      .select('execution.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where(
        'execution.searchedAt >= :from AND execution.searchedAt <= :to',
        range,
      )
      .groupBy('execution.status')
      .getRawMany<{ status: string; count: string }>();

    const averageRow = await this.executions
      .createQueryBuilder('execution')
      .select('AVG(execution.executionDurationMs)', 'average')
      .where(
        'execution.searchedAt >= :from AND execution.searchedAt <= :to',
        range,
      )
      .getRawOne<{ average: string | null }>();

    const byStatus = emptyStatusCounts();
    for (const row of rows) {
      const status = asExecutionStatus(row.status);
      if (status) {
        byStatus[status] = Number(row.count);
      }
    }
    const total = byStatus.success + byStatus.failed + byStatus.empty;
    return {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      total,
      byStatus,
      averageDurationMs:
        averageRow?.average === null || averageRow?.average === undefined
          ? null
          : Number(averageRow.average),
      providerCalls: total,
    };
  }

  private async persist(input: {
    route: FlightRoute;
    departureDate: string;
    returnDate: string | null;
    searchedAt: Date;
    durationMs: number;
    searchUrl: string;
    outcome: NormalizedSearch;
  }): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const execution = manager.create(FlightSearchExecution, {
        routeId: input.route.id,
        route: input.route,
        departureDate: input.departureDate,
        returnDate: input.returnDate,
        searchedAt: input.searchedAt,
        status: input.outcome.status,
        provider: FLIGHT_SEARCH_PROVIDER_NAME,
        errorMessage:
          input.outcome.status === 'failed'
            ? truncate(input.outcome.message)
            : null,
        executionDurationMs: input.durationMs,
        providerSearchId: input.outcome.providerSearchId,
      });
      const savedExecution = await manager.save(execution);

      if (input.outcome.raw !== null && input.outcome.raw !== undefined) {
        await manager.save(
          manager.create(FlightSearchPayload, {
            executionId: savedExecution.id,
            execution: savedExecution,
            raw: input.outcome.raw,
          }),
        );
      }

      if (input.outcome.status !== 'success') {
        return;
      }

      const records = input.outcome.options.map((option) =>
        manager.create(FlightPriceRecord, {
          executionId: savedExecution.id,
          execution: savedExecution,
          routeId: input.route.id,
          route: input.route,
          departureDate: input.departureDate,
          returnDate: input.returnDate,
          price: option.price,
          currency: input.route.currency,
          airline: option.airlines,
          stops: option.stops,
          outboundDurationMinutes: option.outboundDurationMinutes,
          searchUrl: input.searchUrl,
          bookingUrl: option.bookingUrl,
          fareFingerprint: option.fareFingerprint,
          isCheapest: option.isCheapest,
          providerAttributes: option.providerAttributes,
          recordedAt: input.searchedAt,
        }),
      );
      await manager.save(records);
    });
  }
}

function truncate(message: string): string {
  return message.length > 4000 ? message.slice(0, 4000) : message;
}

function parseRange(
  from: string | undefined,
  to: string | undefined,
): { from: Date; to: Date } | null {
  if (!from && !to) {
    return null;
  }
  const start = from ? parseBoundary(from, 'start') : new Date(0);
  const end = to ? parseBoundary(to, 'end') : new Date();
  return { from: start, to: end };
}

function parseBoundary(value: string, edge: 'start' | 'end'): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(
      `${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`,
    );
  }
  return new Date(value);
}

function defaultRange(): { from: Date; to: Date } {
  const to = new Date();
  const from = new Date(to.getTime() - 24 * 60 * 60 * 1000);
  return { from, to };
}

function emptyStatusCounts(): Record<ExecutionStatus, number> {
  return { success: 0, failed: 0, empty: 0 };
}

function asExecutionStatus(value: string): ExecutionStatus | null {
  switch (value) {
    case 'success':
    case 'failed':
    case 'empty':
      return value;
    default:
      return null;
  }
}
