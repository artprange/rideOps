import { Temporal } from "@js-temporal/polyfill";
import type { RideResponse, UpdateRideInput } from "@rideops/shared";

import { parseMeasurement } from "./form";
import type { RideEditValues } from "./EditRidePage/types";

function toRideEditValues(
  ride: RideResponse,
  timezone: string,
): RideEditValues {
  const startedAtLocal = Temporal.Instant.from(ride.startedAt)
    .toZonedDateTimeISO(timezone)
    .toPlainDateTime()
    .toString({ smallestUnit: "millisecond" });

  return {
    title: ride.title,
    startedAtLocal,
    distanceKm: (ride.distanceMeters / 1000).toFixed(6),
    durationMinutes:
      ride.elapsedSeconds === null
        ? ""
        : String(Math.floor(ride.elapsedSeconds / 60)),
    durationSeconds:
      ride.elapsedSeconds === null ? "" : String(ride.elapsedSeconds % 60),
    elevationGainMeters:
      ride.elevationGainMeters === null ? "" : String(ride.elevationGainMeters),
    notes: ride.notes ?? "",
  };
}

function toUpdateRideInput(
  values: RideEditValues,
  original: RideResponse,
  timezone: string,
): UpdateRideInput {
  const initial = toRideEditValues(original, timezone);
  const changes: UpdateRideInput = {};

  if (values.title !== initial.title) {
    const title = values.title.trim();

    if (title.length === 0 || [...title].length > 200) {
      throw new Error("Title must contain between 1 and 200 characters.");
    }

    changes.title = title;
  }

  if (values.startedAtLocal !== initial.startedAtLocal) {
    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(
        values.startedAtLocal,
      )
    ) {
      throw new Error("Enter a valid start date and time.");
    }

    try {
      changes.startedAt = Temporal.PlainDateTime.from(values.startedAtLocal, {
        overflow: "reject",
      })
        .toZonedDateTime(timezone, { disambiguation: "reject" })
        .toInstant()
        .toString({ smallestUnit: "millisecond" });
    } catch (error: unknown) {
      throw new Error(
        `The start time is invalid or ambiguous in ${timezone}. Check the date and any daylight-saving transition.`,
        { cause: error },
      );
    }
  }

  if (values.distanceKm !== initial.distanceKm) {
    const distanceKm = parseMeasurement(
      values.distanceKm,
      "Distance",
      999999.999999,
      6,
    );

    if (distanceKm === null) {
      throw new Error("Distance is required.");
    }

    changes.distanceMeters = Number((distanceKm * 1000).toFixed(3));
  }

  if (
    values.durationMinutes !== initial.durationMinutes ||
    values.durationSeconds !== initial.durationSeconds
  ) {
    const minutes = parseMeasurement(
      values.durationMinutes,
      "Duration minutes",
      35791394,
      0,
    );

    const seconds = parseMeasurement(
      values.durationSeconds,
      "Remaining seconds",
      59,
      0,
    );

    if (minutes === null && seconds === null) {
      changes.elapsedSeconds = null;
    } else {
      const elapsedSeconds = (minutes ?? 0) * 60 + (seconds ?? 0);

      if (elapsedSeconds > 2147483647) {
        throw new Error("Duration must not exceed 2147483647 seconds.");
      }

      changes.elapsedSeconds = elapsedSeconds;
    }
  }

  if (values.elevationGainMeters !== initial.elevationGainMeters) {
    changes.elevationGainMeters = parseMeasurement(
      values.elevationGainMeters,
      "Elevation gain",
      9999999.999,
      3,
    );
  }

  if (values.notes !== initial.notes) {
    const notes = values.notes.trim();

    if ([...notes].length > 5000) {
      throw new Error("Notes must not exceed 5000 characters.");
    }

    changes.notes = notes === "" ? null : notes;
  }

  return changes;
}

export { toRideEditValues, toUpdateRideInput };
