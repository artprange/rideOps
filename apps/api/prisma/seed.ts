import 'reflect-metadata';

import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { config } from 'dotenv';

import { RegisterDto } from '../src/auth/dto/register.dto.js';
import { PasswordService } from '../src/auth/password.service.js';
import { validateEnvironment } from '../src/config/environment.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { demoRides, demoUser } from './seed-data.js';

config({
  path: fileURLToPath(new URL('../../../.env', import.meta.url)),
  quiet: true,
});

async function main(): Promise<void> {
  if (
    process.env.NODE_ENV !== 'development' &&
    process.env.NODE_ENV !== 'test'
  ) {
    throw new Error(
      'Demo seeding requires NODE_ENV=development or NODE_ENV=test.',
    );
  }

  const environment = validateEnvironment(process.env);

  if (!['127.0.0.1', 'localhost', '::1'].includes(environment.POSTGRES_HOST)) {
    throw new Error('Demo seeding requires a local database host.');
  }

  if (!['rideops_demo', 'rideops_e2e'].includes(environment.POSTGRES_DB)) {
    throw new Error('Demo seeding only supports rideops_demo or rideops_e2e.');
  }

  const registration = plainToInstance(RegisterDto, {
    email: demoUser.email,
    password: process.env.DEMO_PASSWORD,
    timezone: demoUser.timezone,
  });

  const errors = validateSync(registration);

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    throw new Error(
      `Invalid demo account configuration: ${messages.join('; ')}`,
    );
  }

  const passwordHash = await new PasswordService().hash(registration.password);

  const adapter = new PrismaPg({
    host: environment.POSTGRES_HOST,
    port: environment.POSTGRES_PORT,
    user: environment.POSTGRES_USER,
    password: environment.POSTGRES_PASSWORD,
    database: environment.POSTGRES_DB,
    max: 2,
    connectionTimeoutMillis: 2000,
  });

  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$transaction(async (transaction) => {
      const conflictingRide = await transaction.ride.findFirst({
        where: {
          id: { in: demoRides.map((ride) => ride.id!) },
          userId: { not: demoUser.id },
        },
        select: { id: true },
      });

      if (conflictingRide) {
        throw new Error('A reserved demo ride ID belongs to another user.');
      }

      await transaction.user.upsert({
        where: { id: demoUser.id },
        create: {
          ...demoUser,
          passwordHash,
        },
        update: {
          email: demoUser.email,
          timezone: demoUser.timezone,
          passwordHash,
        },
      });

      for (const ride of demoRides) {
        await transaction.ride.upsert({
          where: { id: ride.id! },
          create: ride,
          update: {
            source: ride.source,
            title: ride.title,
            startedAt: ride.startedAt,
            distanceMeters: ride.distanceMeters,
            elapsedSeconds: ride.elapsedSeconds,
            elevationGainMeters: ride.elevationGainMeters,
            notes: ride.notes,
          },
        });
      }
    });

    console.info(`Seeded ${demoRides.length} demo rides.`);
    console.info(`Database: ${environment.POSTGRES_DB}`);
    console.info(`Demo email: ${demoUser.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Demo seeding failed.',
  );

  process.exitCode = 1;
});
