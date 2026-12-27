import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { JobsService } from '../jobs/jobs.service';
import { CreateFlightRouteDto } from './dto/create-flight-route.dto';
import { ListFlightRoutesQuery } from './dto/list-flight-routes.query';
import { UpdateFlightRouteDto } from './dto/update-flight-route.dto';
import { FlightRoutesService } from './flight-routes.service';

@Controller('flight-routes')
export class FlightRoutesController {
  constructor(
    private readonly routes: FlightRoutesService,
    private readonly jobs: JobsService,
  ) {}

  @Get()
  findAll(@Query() query: ListFlightRoutesQuery) {
    return this.routes.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.routes.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateFlightRouteDto) {
    return this.routes.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFlightRouteDto,
  ) {
    return this.routes.update(id, dto);
  }

  @Delete(':id')
  deactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.routes.deactivate(id);
  }

  @Post(':id/search')
  search(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.enqueueRoute(id);
  }
}
