import {
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Ride } from '../generated/prisma/client.js';

export type RideChanges = Partial<
  Pick<
    Ride,
    | 'title'
    | 'startedAt'
    | 'distanceMeters'
    | 'elapsedSeconds'
    | 'elevationGainMeters'
    | 'notes'
  >
>;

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

  async update(userId: string, rideId: string, changes: RideChanges) {
    const where = {
      id: rideId,
      ...this.ownerFilter(userId),
    };

    try {
      return await this.prisma.ride.update({
        where,
        data: {
          title: changes.title,
          startedAt: changes.startedAt,
          distanceMeters: changes.distanceMeters,
          elapsedSeconds: changes.elapsedSeconds,
          elevationGainMeters: changes.elevationGainMeters,
          notes: changes.notes,
        },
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

  list(userId: string) {
    return this.prisma.ride.findMany({
      where: this.ownerFilter(userId),
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: 50,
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
}
