import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { CreateRideDto } from './dto/create-ride.dto.js';
import { ListRidesDto } from './dto/list-rides.dto.js';
import type { UpdateRideDto } from './dto/update-ride.dto.js';

@Injectable()
export class RideAccessService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  async findOne(userId: string, rideId: string) {
    const ride = await this.prisma.ride.findUnique({
      where: {
        id: rideId,
        ...this.ownerFilter(userId),
      },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found.');
    }

    return ride;
  }

  private parseDate(value: string): Date {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
      throw new BadRequestException('Invalid date.');
    }

    return date;
  }

  async update(userId: string, rideId: string, changes: UpdateRideDto) {
    const where = {
      id: rideId,
      ...this.ownerFilter(userId),
    };

    const data: Prisma.RideUpdateInput = {
      title: changes.title,
      startedAt:
        changes.startedAt === undefined
          ? undefined
          : this.parseDate(changes.startedAt),
      distanceMeters:
        changes.distanceMeters === undefined
          ? undefined
          : new Prisma.Decimal(changes.distanceMeters),
      elapsedSeconds: changes.elapsedSeconds,
      elevationGainMeters:
        changes.elevationGainMeters === undefined
          ? undefined
          : changes.elevationGainMeters === null
            ? null
            : new Prisma.Decimal(changes.elevationGainMeters),
      notes: changes.notes,
    };

    if (Object.values(data).every((value) => value === undefined)) {
      throw new BadRequestException('Provide at least one field to update.');
    }

    try {
      return await this.prisma.ride.update({
        where,
        data,
      });
    } catch (error: unknown) {
      this.handleMissingRide(error);
    }
  }

  async delete(userId: string, rideId: string): Promise<void> {
    const where = {
      id: rideId,
      ...this.ownerFilter(userId),
    };

    try {
      await this.prisma.ride.delete({ where });
    } catch (error: unknown) {
      this.handleMissingRide(error);
    }
  }

  list(userId: string, query: ListRidesDto = new ListRidesDto()) {
    const owner = this.ownerFilter(userId);

    const from =
      query.from === undefined ? undefined : this.parseDate(query.from);

    const to = query.to === undefined ? undefined : this.parseDate(query.to);

    if (from && to && from.getTime() >= to.getTime()) {
      throw new BadRequestException('from must be earlier than to.');
    }

    return this.prisma.ride.findMany({
      where: {
        ...owner,
        source: query.source,
        startedAt: {
          gte: from,
          lt: to,
        },
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
  }

  totals(userId: string) {
    return this.prisma.ride.aggregate({
      where: this.ownerFilter(userId),
      _count: {
        _all: true,
        elapsedSeconds: true,
        elevationGainMeters: true,
      },
      _sum: {
        distanceMeters: true,
        elapsedSeconds: true,
        elevationGainMeters: true,
      },
    });
  }

  private ownerFilter(userId: string): { userId: string } {
    if (typeof userId !== 'string' || userId.trim() === '') {
      throw new UnauthorizedException('Authentication required.');
    }

    return { userId };
  }

  private handleMissingRide(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException('Ride not found.');
    }

    throw error;
  }
  create(userId: string, input: CreateRideDto) {
    const owner = this.ownerFilter(userId);

    return this.prisma.ride.create({
      data: {
        ...owner,
        source: 'MANUAL',
        title: input.title,
        startedAt: this.parseDate(input.startedAt),
        distanceMeters: new Prisma.Decimal(input.distanceMeters),
        elapsedSeconds: input.elapsedSeconds ?? null,
        elevationGainMeters:
          input.elevationGainMeters == null
            ? null
            : new Prisma.Decimal(input.elevationGainMeters),
        notes: input.notes ?? null,
      },
    });
  }
}
