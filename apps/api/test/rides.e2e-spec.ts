import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { NotFoundException, ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MutationRequestGuard } from '../src/auth/mutation-request.guard.js';
import { SessionAuthGuard } from '../src/auth/session-auth.guard.js';
import { SessionService } from '../src/auth/sessions.service.js';
import { Prisma } from '../src/generated/prisma/client.js';
import type { Ride } from '../src/generated/prisma/client.js';
import { RideAccessService } from '../src/rides/ride-access.service.js';
import { RidesController } from '../src/rides/rides.controller.js';

describe('Ride HTTP endpoints', () => {
  let app: INestApplication<App>;
  let cookie: string;
  let userId: string;
  let ride: Ride;

  const rides = {
    create: vi.fn<RideAccessService['create']>(),
    findOne: vi.fn<RideAccessService['findOne']>(),
    list: vi.fn<RideAccessService['list']>(),
    update: vi.fn<RideAccessService['update']>(),
    delete: vi.fn<RideAccessService['delete']>(),
  };

  function input() {
    return {
      title: 'Morning ride',
      startedAt: '2026-12-01T08:00:00-03:00',
      distanceMeters: 12500.125,
      elapsedSeconds: 2400,
    };
  }

  beforeEach(async () => {
    vi.resetAllMocks();

    userId = randomUUID();
    const token = randomBytes(32).toString('base64url');
    cookie = `rideops_session=${token}`;

    const user = {
      id: userId,
      email: `${randomUUID()}@example.com`,
      timezone: 'America/Sao_Paulo',
      createdAt: new Date(),
    };

    ride = {
      id: randomUUID(),
      userId,
      source: 'MANUAL',
      title: 'Morning ride',
      startedAt: new Date('2026-12-01T11:00:00Z'),
      distanceMeters: new Prisma.Decimal('12500.125'),
      elapsedSeconds: 2400,
      elevationGainMeters: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    rides.create.mockResolvedValue(ride);
    rides.findOne.mockResolvedValue(ride);
    rides.list.mockResolvedValue([ride]);
    rides.update.mockResolvedValue(ride);
    rides.delete.mockResolvedValue(undefined);

    const module = await Test.createTestingModule({
      controllers: [RidesController],
      providers: [
        SessionAuthGuard,
        MutationRequestGuard,
        { provide: RideAccessService, useValue: rides },
        {
          provide: SessionService,
          useValue: {
            validate: vi.fn(async (value: string) =>
              value === token ? user : null,
            ),
          },
        },
        {
          provide: ConfigService,
          useValue: new ConfigService({
            NODE_ENV: 'test',
            WEB_ORIGIN: 'http://localhost:5173',
          }),
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('creates a ride using the authenticated owner', async () => {
    const response = await request(app.getHttpServer())
      .post('/rides')
      .set('Cookie', cookie)
      .set('X-RideOps-Request', '1')
      .send({ ...input(), title: '  Morning ride  ' })
      .expect(201);

    expect(rides.create).toHaveBeenCalledWith(
      userId,
      expect.objectContaining(input()),
    );

    expect(response.body).toEqual({
      id: ride.id,
      source: 'MANUAL',
      title: ride.title,
      startedAt: '2026-12-01T11:00:00.000Z',
      distanceMeters: 12500.125,
      elapsedSeconds: 2400,
      elevationGainMeters: null,
      notes: null,
      createdAt: ride.createdAt.toISOString(),
      updatedAt: ride.updatedAt.toISOString(),
    });
  });

  it('converts pagination query strings into numbers', async () => {
    const response = await request(app.getHttpServer())
      .get('/rides')
      .set('Cookie', cookie)
      .query({ page: '2', limit: '10', source: 'MANUAL' })
      .expect(200);

    expect(rides.list).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({
        page: 2,
        limit: 10,
        source: 'MANUAL',
      }),
    );

    expect(response.body).toMatchObject({
      page: 2,
      limit: 10,
      items: [{ id: ride.id }],
    });
  });

  it('reads a ride using the authenticated owner', async () => {
    await request(app.getHttpServer())
      .get(`/rides/${ride.id}`)
      .set('Cookie', cookie)
      .expect(200);

    expect(rides.findOne).toHaveBeenCalledWith(userId, ride.id);
  });

  it('allows clearing optional fields through PATCH', async () => {
    await request(app.getHttpServer())
      .patch(`/rides/${ride.id}`)
      .set('Cookie', cookie)
      .set('X-RideOps-Request', '1')
      .send({ notes: null })
      .expect(200);

    expect(rides.update).toHaveBeenCalledWith(
      userId,
      ride.id,
      expect.objectContaining({ notes: null }),
    );
  });

  it('deletes a ride and returns no response body', async () => {
    const response = await request(app.getHttpServer())
      .delete(`/rides/${ride.id}`)
      .set('Cookie', cookie)
      .set('X-RideOps-Request', '1')
      .expect(204);

    expect(rides.delete).toHaveBeenCalledWith(userId, ride.id);
    expect(response.text).toBe('');
  });

  it.each([
    ['blank title', { title: '   ' }],
    ['negative distance', { distanceMeters: -1 }],
    ['fractional duration', { elapsedSeconds: 1.5 }],
    ['missing timezone', { startedAt: '2026-12-01T08:00:00' }],
    ['supplied owner', { userId: randomUUID() }],
    ['supplied source', { source: 'GPX' }],
  ])('rejects %s before creating a ride', async (_, changes) => {
    await request(app.getHttpServer())
      .post('/rides')
      .set('Cookie', cookie)
      .set('X-RideOps-Request', '1')
      .send({ ...input(), ...changes })
      .expect(400);

    expect(rides.create).not.toHaveBeenCalled();
  });

  it.each(['title', 'startedAt', 'distanceMeters'])(
    'rejects null for required PATCH field %s',
    async (field) => {
      await request(app.getHttpServer())
        .patch(`/rides/${ride.id}`)
        .set('Cookie', cookie)
        .set('X-RideOps-Request', '1')
        .send({ [field]: null })
        .expect(400);

      expect(rides.update).not.toHaveBeenCalled();
    },
  );

  it.each([{ page: '0' }, { limit: '101' }, { page: 'abc' }])(
    'rejects invalid pagination %j',
    async (query) => {
      await request(app.getHttpServer())
        .get('/rides')
        .set('Cookie', cookie)
        .query(query)
        .expect(400);

      expect(rides.list).not.toHaveBeenCalled();
    },
  );

  it('rejects requests without a session', async () => {
    await request(app.getHttpServer()).get('/rides').expect(401);

    expect(rides.list).not.toHaveBeenCalled();
  });

  it('rejects writes without the required header', async () => {
    await request(app.getHttpServer())
      .post('/rides')
      .set('Cookie', cookie)
      .send(input())
      .expect(403);

    expect(rides.create).not.toHaveBeenCalled();
  });

  it('rejects writes from another origin', async () => {
    await request(app.getHttpServer())
      .post('/rides')
      .set('Cookie', cookie)
      .set('X-RideOps-Request', '1')
      .set('Origin', 'https://untrusted.example')
      .send(input())
      .expect(403);

    expect(rides.create).not.toHaveBeenCalled();
  });

  it('rejects malformed ride IDs', async () => {
    await request(app.getHttpServer())
      .get('/rides/not-a-uuid')
      .set('Cookie', cookie)
      .expect(400);

    expect(rides.findOne).not.toHaveBeenCalled();
  });

  it('returns a generic 404 when the service cannot find an owned ride', async () => {
    rides.findOne.mockRejectedValueOnce(
      new NotFoundException('Ride not found.'),
    );

    await request(app.getHttpServer())
      .get(`/rides/${ride.id}`)
      .set('Cookie', cookie)
      .expect(404)
      .expect({
        message: 'Ride not found.',
        error: 'Not Found',
        statusCode: 404,
      });
  });
});
