import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Destination } from '../database/entities/destination.entity';
import { CreateDestinationDto } from './dto/create-destination.dto';
import { ListDestinationsQuery } from './dto/list-destinations.query';
import { UpdateDestinationDto } from './dto/update-destination.dto';

@Injectable()
export class DestinationsService {
  constructor(
    @InjectRepository(Destination)
    private readonly destinations: Repository<Destination>,
  ) {}

  findAll(query: ListDestinationsQuery): Promise<Destination[]> {
    return this.destinations.find({
      where: query.isActive === undefined ? {} : { isActive: query.isActive },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Destination> {
    const destination = await this.destinations.findOne({ where: { id } });
    if (!destination) {
      throw new NotFoundException(`Destination ${id} not found`);
    }
    return destination;
  }

  async create(dto: CreateDestinationDto): Promise<Destination> {
    const destination = this.destinations.create({
      name: dto.name.trim(),
      countryCode: dto.countryCode.toUpperCase(),
      isActive: dto.isActive ?? true,
    });
    return this.destinations.save(destination);
  }

  async update(id: string, dto: UpdateDestinationDto): Promise<Destination> {
    const destination = await this.findOne(id);
    if (dto.name !== undefined) {
      destination.name = dto.name.trim();
    }
    if (dto.countryCode !== undefined) {
      destination.countryCode = dto.countryCode.toUpperCase();
    }
    if (dto.isActive !== undefined) {
      destination.isActive = dto.isActive;
    }
    return this.destinations.save(destination);
  }

  async deactivate(id: string): Promise<Destination> {
    const destination = await this.findOne(id);
    destination.isActive = false;
    return this.destinations.save(destination);
  }
}
