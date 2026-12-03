interface RideEditValues {
  title: string;
  startedAtLocal: string;
  distanceKm: string;
  durationMinutes: string;
  durationSeconds: string;
  elevationGainMeters: string;
  notes: string;
}

interface RideEditField {
  name: Exclude<keyof RideEditValues, "notes">;
  label: string;
  type: "text" | "datetime-local" | "number";
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}

export type { RideEditValues, RideEditField };
