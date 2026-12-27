import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../common/utils/unique-violation';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { AirportsService } from '../airports/airports.service';
import { CreateFlightRouteDto } from './dto/create-flight-route.dto';
import { ListFlightRoutesQuery } from './dto/list-flight-routes.query';
import { UpdateFlightRouteDto } from './dto/update-flight-route.dto';
import { assertRouteWindow } from './route-window';

const ROUTE_RELATIONS = {
  originAirport: true,
  destinationAirport: true,
} as const;

@Injectable()
export class FlightRoutesService {
  constructor(
    @InjectRepository(FlightRoute)
    private readonly routes: Repository<FlightRoute>,
    private readonly airports: AirportsService,
  ) {}

  findAll(query: ListFlightRoutesQuery): Promise<FlightRoute[]> {
    return this.routes.find({
      where: query.isActive === undefined ? {} : { isActive: query.isActive },
      relations: ROUTE_RELATIONS,
      order: { priority: 'DESC', createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<FlightRoute> {
    const route = await this.routes.findOne({
      where: { id },
      relations: ROUTE_RELATIONS,
    });
    if (!route) {
      throw new NotFoundException(`Flight route ${id} not found`);
    }
    return route;
  }

  async create(dto: CreateFlightRouteDto): Promise<FlightRoute> {
    await this.airports.findOne(dto.originAirportId);
    await this.airports.findOne(dto.destinationAirportId);
    const maxStops = dto.maxStops === undefined ? null : dto.maxStops;
    assertRouteWindow({
      originAirportId: dto.originAirportId,
      destinationAirportId: dto.destinationAirportId,
      minTripDuration: dto.minTripDuration,
      maxTripDuration: dto.maxTripDuration,
      durationStepDays: dto.durationStepDays,
      horizonStartMonths: dto.horizonStartMonths,
      horizonEndMonths: dto.horizonEndMonths,
      departureIntervalDays: dto.departureIntervalDays,
      maxStops,
    });

    const route = this.routes.create({
      originAirportId: dto.originAirportId,
      originAirport: {
        id: dto.originAirportId,
      } as FlightRoute['originAirport'],
      destinationAirportId: dto.destinationAirportId,
      destinationAirport: {
        id: dto.destinationAirportId,
      } as FlightRoute['destinationAirport'],
      tripType: dto.tripType,
      travelClass: dto.travelClass,
      currency: dto.currency.toUpperCase(),
      adults: dto.adults ?? 1,
      maxStops,
      minTripDuration: dto.minTripDuration,
      maxTripDuration: dto.maxTripDuration,
      durationStepDays: dto.durationStepDays,
      horizonStartMonths: dto.horizonStartMonths,
      horizonEndMonths: dto.horizonEndMonths,
      departureIntervalDays: dto.departureIntervalDays,
      priority: dto.priority ?? 0,
      isActive: dto.isActive ?? true,
    });

    try {
      const saved = await this.routes.save(route);
      return this.findOne(saved.id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A matching flight route already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateFlightRouteDto): Promise<FlightRoute> {
    const route = await this.findOne(id);
    if (dto.originAirportId !== undefined) {
      await this.airports.findOne(dto.originAirportId);
      route.originAirportId = dto.originAirportId;
      route.originAirport = {
        id: dto.originAirportId,
      } as FlightRoute['originAirport'];
    }
    if (dto.destinationAirportId !== undefined) {
      await this.airports.findOne(dto.destinationAirportId);
      route.destinationAirportId = dto.destinationAirportId;
      route.destinationAirport = {
        id: dto.destinationAirportId,
      } as FlightRoute['destinationAirport'];
    }
    if (dto.tripType !== undefined) {
      route.tripType = dto.tripType;
    }
    if (dto.travelClass !== undefined) {
      route.travelClass = dto.travelClass;
    }
    if (dto.currency !== undefined) {
      route.currency = dto.currency.toUpperCase();
    }
    if (dto.adults !== undefined) {
      route.adults = dto.adults;
    }
    if (dto.maxStops !== undefined) {
      route.maxStops = dto.maxStops;
    }
    if (dto.minTripDuration !== undefined) {
      route.minTripDuration = dto.minTripDuration;
    }
    if (dto.maxTripDuration !== undefined) {
      route.maxTripDuration = dto.maxTripDuration;
    }
    if (dto.durationStepDays !== undefined) {
      route.durationStepDays = dto.durationStepDays;
    }
    if (dto.horizonStartMonths !== undefined) {
      route.horizonStartMonths = dto.horizonStartMonths;
    }
    if (dto.horizonEndMonths !== undefined) {
      route.horizonEndMonths = dto.horizonEndMonths;
    }
    if (dto.departureIntervalDays !== undefined) {
      route.departureIntervalDays = dto.departureIntervalDays;
    }
    if (dto.priority !== undefined) {
      route.priority = dto.priority;
    }
    if (dto.isActive !== undefined) {
      route.isActive = dto.isActive;
    }

    assertRouteWindow({
      originAirportId: route.originAirportId,
      destinationAirportId: route.destinationAirportId,
      minTripDuration: route.minTripDuration,
      maxTripDuration: route.maxTripDuration,
      durationStepDays: route.durationStepDays,
      horizonStartMonths: route.horizonStartMonths,
      horizonEndMonths: route.horizonEndMonths,
      departureIntervalDays: route.departureIntervalDays,
      maxStops: route.maxStops,
    });

    try {
      await this.routes.save(route);
      return this.findOne(id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A matching flight route already exists');
      }
      throw error;
    }
  }

  async deactivate(id: string): Promise<FlightRoute> {
    const route = await this.findOne(id);
    route.isActive = false;
    await this.routes.save(route);
    return this.findOne(id);
  }
}
