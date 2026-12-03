import type {
  CreateRideInput,
  ListRidesInput,
  ListRidesResponse,
  RideResponse,
  UpdateRideInput,
} from "@rideops/shared";

import { apiRequest } from "../../lib/api";

function listRides(
  input: ListRidesInput = {},
  signal?: AbortSignal,
): Promise<ListRidesResponse> {
  const params = new URLSearchParams({
    page: String(input.page ?? 1),
    limit: String(input.limit ?? 20),
  });

  if (input.source !== undefined) {
    params.set("source", input.source);
  }

  if (input.from !== undefined) {
    params.set("from", input.from);
  }

  if (input.to !== undefined) {
    params.set("to", input.to);
  }

  return apiRequest<ListRidesResponse>(`/rides?${params.toString()}`, {
    signal,
  });
}

function getRide(id: string, signal?: AbortSignal): Promise<RideResponse> {
  return apiRequest<RideResponse>(`/rides/${encodeURIComponent(id)}`, {
    signal,
  });
}

function createRide(input: CreateRideInput): Promise<RideResponse> {
  return apiRequest<RideResponse>("/rides", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

function updateRide(id: string, input: UpdateRideInput): Promise<RideResponse> {
  return apiRequest<RideResponse>(`/rides/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

function deleteRide(id: string): Promise<void> {
  return apiRequest<void>(`/rides/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export { listRides, getRide, createRide, updateRide, deleteRide };
