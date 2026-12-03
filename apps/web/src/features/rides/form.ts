import { Temporal } from "@js-temporal/polyfill";
import type { CreateRideInput } from "@rideops/shared";

import type { RideFormValues } from "./CreateRidePage/types";

function parseMeasurement(
  raw: string,
  label: string,
  max: number,
  decimalPlaces: number,
): number | null {
  const value = raw.trim();

  if (value === "") {
    return null;
  }

  const pattern =
    decimalPlaces === 0
      ? /^\d+$/
      : new RegExp(`^\\d+(?:\\.\\d{1,${decimalPlaces}})?$`);

  if (!pattern.test(value)) {
    throw new Error(
      decimalPlaces === 0
        ? `${label} must be a nonnegative whole number.`
        : `${label} must be a nonnegative number with at most ${decimalPlaces} decimal places.`,
    );
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed > max) {
    throw new Error(`${label} must not exceed ${max}.`);
  }

  return parsed;
}

function toCreateRideInput(
  values: RideFormValues,
  timezone: string,
): CreateRideInput {
  const title = values.title.trim();

  if (title.length === 0 || [...title].length > 200) {
    throw new Error("Title must contain between 1 and 200 characters.");
  }

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(values.startedAtLocal)
  ) {
    throw new Error("Enter a valid start date and time.");
  }

  let startedAt: string;

  try {
    startedAt = Temporal.PlainDateTime.from(values.startedAtLocal, {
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

  const distanceKm = parseMeasurement(
    values.distanceKm,
    "Distance",
    999999.999999,
    6,
  );

  if (distanceKm === null) {
    throw new Error("Distance is required.");
  }

  const durationMinutes = parseMeasurement(
    values.durationMinutes,
    "Duration",
    35791394,
    0,
  );

  const elevationGainMeters = parseMeasurement(
    values.elevationGainMeters,
    "Elevation gain",
    9999999.999,
    3,
  );

  const notes = values.notes.trim();

  if ([...notes].length > 5000) {
    throw new Error("Notes must not exceed 5000 characters.");
  }

  return {
    title,
    startedAt,
    distanceMeters: Number((distanceKm * 1000).toFixed(3)),
    elapsedSeconds: durationMinutes === null ? null : durationMinutes * 60,
    elevationGainMeters,
    notes: notes === "" ? null : notes,
  };
}

export { parseMeasurement, toCreateRideInput };
