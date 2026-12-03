import type { RideResponse } from '@rideops/shared';
import type { Ride } from '../generated/prisma/client.js';

function toRideResponse(ride: Ride): RideResponse {
  return {
    id: ride.id,
    source: ride.source,
    title: ride.title,
    startedAt: ride.startedAt.toISOString(),
    distanceMeters: ride.distanceMeters.toNumber(),
    elapsedSeconds: ride.elapsedSeconds,
    elevationGainMeters: ride.elevationGainMeters?.toNumber() ?? null,
    notes: ride.notes,
    createdAt: ride.createdAt.toISOString(),
    updatedAt: ride.updatedAt.toISOString(),
  };
}

export { toRideResponse };
