/*
  Warnings:

  - A unique constraint covering the columns `[id,userId]` on the table `Ride` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "Track" (
    "id" UUID NOT NULL,
    "rideId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Track_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackPoint" (
    "trackId" UUID NOT NULL,
    "segmentIndex" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "elevationMeters" DECIMAL(10,3),
    "recordedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TrackPoint_pkey" PRIMARY KEY ("trackId","segmentIndex","sequence")
);

-- CreateTable
CREATE TABLE "ImportRecord" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "rideId" UUID,
    "checksum" VARCHAR(64) NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'PROCESSING',
    "errorCode" VARCHAR(100),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "finishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ImportRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Track_rideId_key" ON "Track"("rideId");

-- CreateIndex
CREATE INDEX "ImportRecord_userId_createdAt_idx" ON "ImportRecord"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ImportRecord_rideId_userId_key" ON "ImportRecord"("rideId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ImportRecord_completed_checksum_key" ON "ImportRecord"("userId", "checksum") WHERE ("status" = 'COMPLETED');

-- CreateIndex
CREATE UNIQUE INDEX "Ride_id_userId_key" ON "Ride"("id", "userId");

-- AddForeignKey
ALTER TABLE "Track" ADD CONSTRAINT "Track_rideId_fkey" FOREIGN KEY ("rideId") REFERENCES "Ride"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackPoint" ADD CONSTRAINT "TrackPoint_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportRecord" ADD CONSTRAINT "ImportRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportRecord" ADD CONSTRAINT "ImportRecord_rideId_userId_fkey" FOREIGN KEY ("rideId", "userId") REFERENCES "Ride"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;


-- Validate point ordering and coordinates.
ALTER TABLE "TrackPoint"
  ADD CONSTRAINT "TrackPoint_segmentIndex_valid"
    CHECK ("segmentIndex" >= 0),

  ADD CONSTRAINT "TrackPoint_sequence_valid"
    CHECK ("sequence" >= 0),

  ADD CONSTRAINT "TrackPoint_latitude_valid"
    CHECK ("latitude" BETWEEN -90 AND 90),

  ADD CONSTRAINT "TrackPoint_longitude_valid"
    CHECK ("longitude" BETWEEN -180 AND 180),

  ADD CONSTRAINT "TrackPoint_elevationMeters_valid"
    CHECK (
      "elevationMeters" IS NULL
      OR "elevationMeters" NOT IN (
        'NaN'::numeric,
        'Infinity'::numeric,
        '-Infinity'::numeric
      )
    );

-- Require canonical SHA-256 checksums and consistent import states.
ALTER TABLE "ImportRecord"
  ADD CONSTRAINT "ImportRecord_checksum_valid"
    CHECK ("checksum" ~ '^[0-9a-f]{64}$'),

  ADD CONSTRAINT "ImportRecord_status_valid"
    CHECK (
      (
        "status" = 'PROCESSING'
        AND "rideId" IS NULL
        AND "finishedAt" IS NULL
        AND "errorCode" IS NULL
      )
      OR
      (
        "status" = 'COMPLETED'
        AND "rideId" IS NOT NULL
        AND "finishedAt" IS NOT NULL
        AND "errorCode" IS NULL
      )
      OR
      (
        "status" = 'FAILED'
        AND "rideId" IS NULL
        AND "finishedAt" IS NOT NULL
        AND "errorCode" IS NOT NULL
        AND length(btrim("errorCode")) > 0
      )
    ),

  ADD CONSTRAINT "ImportRecord_finishedAt_valid"
    CHECK (
      "finishedAt" IS NULL
      OR "finishedAt" >= "createdAt"
    );