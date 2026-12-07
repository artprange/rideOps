import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { validateEnvironment } from '../src/config/environment.js';

describe('GPX database integrity', () => {
  let client: Client;
  let aliceId: string;
  let bobId: string;
  let aliceRideId: string;
  let secondAliceRideId: string;
  let bobRideId: string;
  let trackId: string;

  const checksum = 'a'.repeat(64);

  beforeAll(async () => {
    const environment = validateEnvironment(process.env);

    if (
      process.env.RIDEOPS_E2E !== '1' ||
      environment.NODE_ENV !== 'test' ||
      environment.POSTGRES_HOST !== '127.0.0.1' ||
      environment.POSTGRES_PORT !== 55432 ||
      environment.POSTGRES_USER !== 'rideops_e2e' ||
      environment.POSTGRES_DB !== 'rideops_e2e'
    ) {
      throw new Error(
        'Run npm run test:browser from the repository root to use the disposable database.',
      );
    }

    client = new Client({
      host: environment.POSTGRES_HOST,
      port: environment.POSTGRES_PORT,
      user: environment.POSTGRES_USER,
      password: environment.POSTGRES_PASSWORD,
      database: environment.POSTGRES_DB,
      connectionTimeoutMillis: 2000,
    });

    await client.connect();
  });

  beforeEach(async () => {
    await client.query('BEGIN');

    aliceId = randomUUID();
    bobId = randomUUID();
    aliceRideId = randomUUID();
    secondAliceRideId = randomUUID();
    bobRideId = randomUUID();
    trackId = randomUUID();

    for (const userId of [aliceId, bobId]) {
      await client.query(
        `
          INSERT INTO "User" (
            id, email, "passwordHash", timezone, "updatedAt"
          )
          VALUES ($1, $2, $3, 'UTC', CURRENT_TIMESTAMP)
        `,
        [userId, `${userId}@example.invalid`, 'not-a-real-password-hash'],
      );
    }

    for (const [rideId, userId] of [
      [aliceRideId, aliceId],
      [secondAliceRideId, aliceId],
      [bobRideId, bobId],
    ]) {
      await client.query(
        `
          INSERT INTO "Ride" (
            id, "userId", source, title,
            "startedAt", "distanceMeters", "updatedAt"
          )
          VALUES (
            $1, $2, 'GPX', 'GPX integrity fixture',
            CURRENT_TIMESTAMP, 1000, CURRENT_TIMESTAMP
          )
        `,
        [rideId, userId],
      );
    }

    await client.query('INSERT INTO "Track" (id, "rideId") VALUES ($1, $2)', [
      trackId,
      aliceRideId,
    ]);
  });

  afterEach(async () => {
    await client?.query('ROLLBACK');
  });

  afterAll(async () => {
    await client?.end();
  });

  async function expectRejected(
    operation: () => Promise<unknown>,
    code: string,
    constraint?: string,
  ): Promise<void> {
    await client.query('SAVEPOINT expected_rejection');

    try {
      await expect(operation()).rejects.toMatchObject({
        code,
        ...(constraint ? { constraint } : {}),
      });
    } finally {
      await client.query('ROLLBACK TO SAVEPOINT expected_rejection');
      await client.query('RELEASE SAVEPOINT expected_rejection');
    }
  }

  async function createImport({
    userId = aliceId,
    rideId = null,
    status = 'PROCESSING',
    fileChecksum = checksum,
    errorCode = null,
  }: {
    userId?: string;
    rideId?: string | null;
    status?: 'PROCESSING' | 'COMPLETED' | 'FAILED';
    fileChecksum?: string;
    errorCode?: string | null;
  } = {}): Promise<string> {
    const id = randomUUID();

    await client.query(
      `
        INSERT INTO "ImportRecord" (
          id, "userId", "rideId", checksum, status,
          "errorCode", "updatedAt", "finishedAt"
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP,
          CASE
            WHEN $5::"ImportStatus" = 'PROCESSING' THEN NULL
            ELSE CURRENT_TIMESTAMP
          END
        )
      `,
      [id, userId, rideId, fileChecksum, status, errorCode],
    );

    return id;
  }

  async function createPoint(): Promise<void> {
    await client.query(
      `
        INSERT INTO "TrackPoint" (
          "trackId", "segmentIndex", sequence, latitude, longitude
        )
        VALUES ($1, 0, 0, 0, 0)
      `,
      [trackId],
    );
  }

  it('preserves segment identity and explicit point ordering', async () => {
    await client.query(
      `
        INSERT INTO "TrackPoint" (
          "trackId", "segmentIndex", sequence,
          latitude, longitude, "elevationMeters"
        )
        VALUES
          ($1, 1, 0, -90, -180, -20.5),
          ($1, 0, 1, 90, 180, NULL),
          ($1, 0, 0, 0, 0, 0)
      `,
      [trackId],
    );

    const result = await client.query(
      `
        SELECT
          "segmentIndex", sequence,
          "elevationMeters", "recordedAt"
        FROM "TrackPoint"
        WHERE "trackId" = $1
        ORDER BY "segmentIndex", sequence
      `,
      [trackId],
    );

    expect(result.rows).toEqual([
      {
        segmentIndex: 0,
        sequence: 0,
        elevationMeters: '0.000',
        recordedAt: null,
      },
      {
        segmentIndex: 0,
        sequence: 1,
        elevationMeters: null,
        recordedAt: null,
      },
      {
        segmentIndex: 1,
        sequence: 0,
        elevationMeters: '-20.500',
        recordedAt: null,
      },
    ]);
  });

  it('rejects duplicate point positions within a segment', async () => {
    await createPoint();

    await expectRejected(() => createPoint(), '23505', 'TrackPoint_pkey');
  });

  it('allows only one track per ride', async () => {
    await expectRejected(
      () =>
        client.query('INSERT INTO "Track" (id, "rideId") VALUES ($1, $2)', [
          randomUUID(),
          aliceRideId,
        ]),
      '23505',
      'Track_rideId_key',
    );
  });

  it('rejects invalid positions, coordinates, and elevation', async () => {
    await createPoint();

    const cases = [
      ['segmentIndex', -1, 'TrackPoint_segmentIndex_valid'],
      ['sequence', -1, 'TrackPoint_sequence_valid'],
      ['latitude', -90.1, 'TrackPoint_latitude_valid'],
      ['latitude', 90.1, 'TrackPoint_latitude_valid'],
      ['latitude', 'NaN', 'TrackPoint_latitude_valid'],
      ['latitude', 'Infinity', 'TrackPoint_latitude_valid'],
      ['latitude', '-Infinity', 'TrackPoint_latitude_valid'],
      ['longitude', -180.1, 'TrackPoint_longitude_valid'],
      ['longitude', 180.1, 'TrackPoint_longitude_valid'],
      ['longitude', 'NaN', 'TrackPoint_longitude_valid'],
      ['longitude', 'Infinity', 'TrackPoint_longitude_valid'],
      ['longitude', '-Infinity', 'TrackPoint_longitude_valid'],
      ['elevationMeters', 'NaN', 'TrackPoint_elevationMeters_valid'],
    ] as const;

    for (const [column, value, constraint] of cases) {
      await expectRejected(
        () =>
          client.query(
            `
              UPDATE "TrackPoint"
              SET "${column}" = $1
              WHERE "trackId" = $2
            `,
            [value, trackId],
          ),
        '23514',
        constraint,
      );
    }

    for (const value of ['Infinity', '-Infinity']) {
      await expectRejected(
        () =>
          client.query(
            `
              UPDATE "TrackPoint"
              SET "elevationMeters" = $1
              WHERE "trackId" = $2
            `,
            [value, trackId],
          ),
        '22003',
      );
    }
  });

  it('rejects malformed or noncanonical checksums', async () => {
    for (const fileChecksum of [
      'a'.repeat(63),
      'A'.repeat(64),
      'g'.repeat(64),
    ]) {
      await expectRejected(
        () => createImport({ fileChecksum }),
        '23514',
        'ImportRecord_checksum_valid',
      );
    }
  });

  it('rejects duplicate completed imports for the same user', async () => {
    await createImport({
      rideId: aliceRideId,
      status: 'COMPLETED',
    });

    await expectRejected(
      () =>
        createImport({
          rideId: secondAliceRideId,
          status: 'COMPLETED',
        }),
      '23505',
      'ImportRecord_completed_checksum_key',
    );

    const pendingId = await createImport();

    await expectRejected(
      () =>
        client.query(
          `
            UPDATE "ImportRecord"
            SET status = 'COMPLETED',
                "rideId" = $1,
                "finishedAt" = CURRENT_TIMESTAMP,
                "updatedAt" = CURRENT_TIMESTAMP
            WHERE id = $2
          `,
          [secondAliceRideId, pendingId],
        ),
      '23505',
      'ImportRecord_completed_checksum_key',
    );
  });

  it('allows different users to complete imports of the same file', async () => {
    await createImport({
      rideId: aliceRideId,
      status: 'COMPLETED',
    });

    await createImport({
      userId: bobId,
      rideId: bobRideId,
      status: 'COMPLETED',
    });

    const result = await client.query(
      `
        SELECT count(*)::int AS total
        FROM "ImportRecord"
        WHERE checksum = $1
          AND status = 'COMPLETED'
          AND "userId" IN ($2, $3)
      `,
      [checksum, aliceId, bobId],
    );

    expect(result.rows).toEqual([{ total: 2 }]);
  });

  it('allows another attempt after a failed import', async () => {
    await createImport({
      status: 'FAILED',
      errorCode: 'INVALID_GPX',
    });

    const retryId = await createImport();

    await client.query(
      `
        UPDATE "ImportRecord"
        SET status = 'COMPLETED',
            "rideId" = $1,
            "finishedAt" = CURRENT_TIMESTAMP,
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE id = $2
      `,
      [aliceRideId, retryId],
    );

    const result = await client.query(
      `
        SELECT status
        FROM "ImportRecord"
        WHERE "userId" = $1
        ORDER BY status
      `,
      [aliceId],
    );

    expect(result.rows).toEqual([
      { status: 'COMPLETED' },
      { status: 'FAILED' },
    ]);
  });

  it('rejects linking an import to another user’s ride', async () => {
    await expectRejected(
      () =>
        createImport({
          userId: bobId,
          rideId: aliceRideId,
          status: 'COMPLETED',
        }),
      '23503',
      'ImportRecord_rideId_userId_fkey',
    );
  });

  it('rejects inconsistent import states', async () => {
    const cases = [
      { status: 'COMPLETED' },
      {
        status: 'COMPLETED',
        rideId: aliceRideId,
        errorCode: 'UNEXPECTED_ERROR',
      },
      { status: 'PROCESSING', rideId: aliceRideId },
      { status: 'PROCESSING', errorCode: 'UNEXPECTED_ERROR' },
      { status: 'FAILED' },
      { status: 'FAILED', errorCode: '   ' },
      {
        status: 'FAILED',
        rideId: aliceRideId,
        errorCode: 'INVALID_GPX',
      },
    ] as const;

    for (const input of cases) {
      await expectRejected(
        () => createImport(input),
        '23514',
        'ImportRecord_status_valid',
      );
    }

    const pendingId = await createImport();

    await expectRejected(
      () =>
        client.query(
          `
            UPDATE "ImportRecord"
            SET "finishedAt" = CURRENT_TIMESTAMP
            WHERE id = $1
          `,
          [pendingId],
        ),
      '23514',
      'ImportRecord_status_valid',
    );

    const completedId = await createImport({
      rideId: aliceRideId,
      status: 'COMPLETED',
    });

    await expectRejected(
      () =>
        client.query(
          'UPDATE "ImportRecord" SET "finishedAt" = NULL WHERE id = $1',
          [completedId],
        ),
      '23514',
      'ImportRecord_status_valid',
    );

    await expectRejected(
      () =>
        client.query(
          `
            UPDATE "ImportRecord"
            SET "finishedAt" = "createdAt" - INTERVAL '1 second'
            WHERE id = $1
          `,
          [completedId],
        ),
      '23514',
      'ImportRecord_finishedAt_valid',
    );
  });

  it('cascades ride deletion without deleting another owner’s data', async () => {
    await createPoint();

    const aliceImportId = await createImport({
      rideId: aliceRideId,
      status: 'COMPLETED',
    });

    const bobImportId = await createImport({
      userId: bobId,
      rideId: bobRideId,
      status: 'COMPLETED',
    });

    await client.query('DELETE FROM "Ride" WHERE id = $1', [aliceRideId]);

    const result = await client.query(
      `
        SELECT
          (
            SELECT count(*)::int FROM "Track" WHERE id = $1
          ) AS tracks,
          (
            SELECT count(*)::int FROM "TrackPoint"
            WHERE "trackId" = $1
          ) AS points,
          (
            SELECT count(*)::int FROM "ImportRecord"
            WHERE id = $2
          ) AS "deletedImports",
          (
            SELECT count(*)::int FROM "ImportRecord"
            WHERE id = $3
          ) AS "otherImports",
          (
            SELECT count(*)::int FROM "Ride" WHERE id = $4
          ) AS "otherRides",
          (
            SELECT count(*)::int FROM "User"
            WHERE id IN ($5, $6)
          ) AS users
      `,
      [trackId, aliceImportId, bobImportId, bobRideId, aliceId, bobId],
    );

    expect(result.rows).toEqual([
      {
        tracks: 0,
        points: 0,
        deletedImports: 0,
        otherImports: 1,
        otherRides: 1,
        users: 2,
      },
    ]);

    await createImport({
      rideId: secondAliceRideId,
      status: 'COMPLETED',
    });
  });
});
