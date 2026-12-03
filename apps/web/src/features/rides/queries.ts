import { queryOptions } from "@tanstack/react-query";
import { getRide, listRides } from "./api";

const ridesPageSize = 20;

function ridesQueryOptions(userId: string, page: number) {
  return queryOptions({
    queryKey: ["rides", userId, "list", { page, limit: ridesPageSize }],
    queryFn: ({ signal }) => listRides({ page, limit: ridesPageSize }, signal),
    retry: false,
  });
}

function rideQueryOptions(userId: string, rideId: string) {
  return queryOptions({
    queryKey: ["rides", userId, "detail", rideId],
    queryFn: ({ signal }) => getRide(rideId, signal),
    retry: false,
  });
}

export { ridesPageSize, ridesQueryOptions, rideQueryOptions };
