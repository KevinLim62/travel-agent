import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../common/utils/unique-violation';
import { Airport } from '../database/entities/airport.entity';
import type { Destination } from '../database/entities/destination.entity';
import { FlightRoute } from '../database/entities/flight-route.entity';
import { DestinationsService } from '../destinations/destinations.service';
import { CreateAirportDto } from './dto/create-airport.dto';
import { UpdateAirportDto } from './dto/update-airport.dto';

@Injectable()
export class AirportsService {
  constructor(
    @InjectRepository(Airport)
    private readonly airports: Repository<Airport>,
    @InjectRepository(FlightRoute)
    private readonly routes: Repository<FlightRoute>,
    private readonly destinations: DestinationsService,
  ) {}

  findAll(): Promise<Airport[]> {
    return this.airports.find({ order: { iataCode: 'ASC' } });
  }

  async findOne(id: string): Promise<Airport> {
    const airport = await this.airports.findOne({ where: { id } });
    if (!airport) {
      throw new NotFoundException(`Airport ${id} not found`);
    }
    return airport;
  }

  async create(dto: CreateAirportDto): Promise<Airport> {
    if (dto.destinationId) {
      await this.destinations.findOne(dto.destinationId);
    }
    const destinationId = dto.destinationId ?? null;
    const airport = this.airports.create({
      iataCode: dto.iataCode.toUpperCase(),
      name: dto.name.trim(),
      city: dto.city.trim(),
      countryCode: dto.countryCode.toUpperCase(),
      destinationId,
      destination: destinationReference(destinationId),
    });
    try {
      return await this.airports.save(airport);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `Airport ${airport.iataCode} already exists`,
        );
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateAirportDto): Promise<Airport> {
    const airport = await this.findOne(id);
    if (dto.destinationId) {
      await this.destinations.findOne(dto.destinationId);
    }
    if (dto.iataCode !== undefined) {
      airport.iataCode = dto.iataCode.toUpperCase();
    }
    if (dto.name !== undefined) {
      airport.name = dto.name.trim();
    }
    if (dto.city !== undefined) {
      airport.city = dto.city.trim();
    }
    if (dto.countryCode !== undefined) {
      airport.countryCode = dto.countryCode.toUpperCase();
    }
    if (dto.destinationId !== undefined) {
      airport.destinationId = dto.destinationId;
      airport.destination = destinationReference(dto.destinationId);
    }
    try {
      return await this.airports.save(airport);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `Airport ${airport.iataCode} already exists`,
        );
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    const referenced = await this.routes
      .createQueryBuilder('route')
      .where(
        'route.originAirportId = :id OR route.destinationAirportId = :id',
        {
          id,
        },
      )
      .getCount();
    if (referenced > 0) {
      throw new ConflictException('Airport is used by a flight route');
    }
    await this.airports.delete(id);
  }
}

function destinationReference(
  destinationId: string | null,
): Destination | null {
  if (!destinationId) {
    return null;
  }
  return { id: destinationId } as Destination;
}
