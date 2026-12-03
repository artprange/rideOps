type RideSource = "MANUAL" | "GPX";

interface RideResponse {
  id: string;
  source: RideSource;
  title: string;
  startedAt: string;
  distanceMeters: number;
  elapsedSeconds: number | null;
  elevationGainMeters: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CreateRideInput {
  title: string;
  startedAt: string;
  distanceMeters: number;
  elapsedSeconds?: number | null;
  elevationGainMeters?: number | null;
  notes?: string | null;
}

type UpdateRideInput = Partial<CreateRideInput>;

interface ListRidesInput {
  page?: number;
  limit?: number;
  source?: RideSource;
  from?: string;
  to?: string;
}

interface ListRidesResponse {
  items: RideResponse[];
  page: number;
  limit: number;
}

export type {
  RideSource,
  RideResponse,
  CreateRideInput,
  UpdateRideInput,
  ListRidesInput,
  ListRidesResponse,
};
