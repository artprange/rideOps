import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { MutationRequestGuard } from '../auth/mutation-request.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/session-auth.guard.js';
import { CreateRideDto } from './dto/create-ride.dto.js';
import { ListRidesDto } from './dto/list-rides.dto.js';
import { UpdateRideDto } from './dto/update-ride.dto.js';
import { RideAccessService } from './ride-access.service.js';
import { toRideResponse } from './ride-response.js';

@Controller('rides')
@UseGuards(SessionAuthGuard, MutationRequestGuard)
export class RidesController {
  constructor(
    @Inject(RideAccessService)
    private readonly rides: RideAccessService,
  ) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() input: CreateRideDto,
  ) {
    const ride = await this.rides.create(request.user.id, input);

    return toRideResponse(ride);
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  async list(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListRidesDto,
  ) {
    const rides = await this.rides.list(request.user.id, query);

    return {
      items: rides.map(toRideResponse),
      page: query.page,
      limit: query.limit,
    };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  async findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    const ride = await this.rides.findOne(request.user.id, id);

    return toRideResponse(ride);
  }

  @Patch(':id')
  @Header('Cache-Control', 'no-store')
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: UpdateRideDto,
  ) {
    const ride = await this.rides.update(request.user.id, id, input);

    return toRideResponse(ride);
  }

  @Delete(':id')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async delete(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.rides.delete(request.user.id, id);
  }
}
