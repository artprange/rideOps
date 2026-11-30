import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../database/prisma.service.js';
import { AppModule } from '../app.module.js';
import { RideAccessService } from './ride-access.service.js';

describe('Ride ownership with PostgreSQL', () => {
  let module: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    prisma = module.get(PrismaService);
    await prisma.$connect();
  });

  afterAll(async () => {
    await module?.close();
  });

  it('isolates reads, writes, lists, and totals by owner', async () => {
    const rollback = new Error('Rollback ownership test fixtures');

    try {
      await prisma.$transaction(
        async (tx) => {
          const createUser = () =>
            tx.user.create({
              data: {
                email: `${randomUUID()}@example.invalid`,
                passwordHash: 'not-a-real-password-hash',
                timezone: 'UTC',
              },
            });

          const alice = await createUser();
          const bob = await createUser();

          const aliceRide = await tx.ride.create({
            data: {
              userId: alice.id,
              source: 'MANUAL',
              title: 'Alice ride',
              startedAt: new Date(),
              distanceMeters: 1000,
              elapsedSeconds: 300,
            },
          });

          const bobRide = await tx.ride.create({
            data: {
              userId: bob.id,
              source: 'MANUAL',
              title: 'Bob private ride',
              startedAt: new Date(),
              distanceMeters: 9000,
              elapsedSeconds: 1800,
            },
          });

          const scopedModule = await Test.createTestingModule({
            providers: [
              RideAccessService,
              {
                provide: PrismaService,
                // Expose only the transaction delegate used by this service.
                // The outer module owns the Prisma client's lifecycle.
                useValue: { ride: tx.ride },
              },
            ],
          }).compile();

          const rides = scopedModule.get(RideAccessService);

          try {
            await expect(
              rides.findOne(alice.id, aliceRide.id),
            ).resolves.toMatchObject({
              id: aliceRide.id,
              userId: alice.id,
            });

            for (const rideId of [bobRide.id, randomUUID()]) {
              await expect(
                rides.findOne(alice.id, rideId),
              ).rejects.toBeInstanceOf(NotFoundException);

              await expect(
                rides.update(alice.id, rideId, {
                  title: 'Unauthorized change',
                }),
              ).rejects.toBeInstanceOf(NotFoundException);

              await expect(
                rides.delete(alice.id, rideId),
              ).rejects.toBeInstanceOf(NotFoundException);
            }

            await expect(
              tx.ride.findUnique({ where: { id: bobRide.id } }),
            ).resolves.toEqual(bobRide);

            const listed = await rides.list(alice.id);

            expect(listed.map((ride) => ride.id)).toEqual([aliceRide.id]);

            const totals = await rides.totals(alice.id);

            expect(totals._count._all).toBe(1);
            expect(totals._sum.distanceMeters?.toString()).toBe('1000');
            expect(totals._sum.elapsedSeconds).toBe(300);
            expect(totals._count.elevationGainMeters).toBe(0);
            expect(totals._sum.elevationGainMeters).toBeNull();

            expect(() => rides.list('')).toThrow(UnauthorizedException);
            expect(() => rides.totals('')).toThrow(UnauthorizedException);

            const changes = {
              title: 'Updated by Alice',
              userId: bob.id,
            };

            await expect(
              rides.update(alice.id, aliceRide.id, changes),
            ).resolves.toMatchObject({
              title: 'Updated by Alice',
              userId: alice.id,
            });

            await rides.delete(alice.id, aliceRide.id);

            await expect(
              tx.ride.findUnique({ where: { id: aliceRide.id } }),
            ).resolves.toBeNull();

            await expect(
              tx.ride.findUnique({ where: { id: bobRide.id } }),
            ).resolves.toEqual(bobRide);
          } finally {
            await scopedModule.close();
          }

          throw rollback;
        },
        { timeout: 15000 },
      );
    } catch (error: unknown) {
      if (error !== rollback) {
        throw error;
      }
    }
  });
});
