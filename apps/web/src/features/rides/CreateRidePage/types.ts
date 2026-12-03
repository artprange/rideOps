interface RideFormValues {
  title: string;
  startedAtLocal: string;
  distanceKm: string;
  durationMinutes: string;
  elevationGainMeters: string;
  notes: string;
}

interface RideInputField {
  name: Exclude<keyof RideFormValues, "notes">;
  label: string;
  type: "text" | "datetime-local" | "number";
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}

export type { RideFormValues, RideInputField };
