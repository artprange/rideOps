import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Navigate } from "@tanstack/react-router";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AppRoutes } from "@/constants/routes";
import { ApiError } from "@/lib/api";

import { createRide } from "../api";
import { toCreateRideInput } from "../form";
import { createRidePageStyles as styles } from "./styles";
import type { RideFormValues, RideInputField } from "./types";

const routeApi = getRouteApi("/rides/new");

const fields: ReadonlyArray<RideInputField> = [
  {
    name: "title",
    label: "Title",
    type: "text",
    required: true,
    maxLength: 200,
  },
  {
    name: "startedAtLocal",
    label: "Start date and time",
    type: "datetime-local",
    required: true,
    step: 1,
  },
  {
    name: "distanceKm",
    label: "Distance (km)",
    type: "number",
    required: true,
    min: 0,
    max: 999999.999999,
    step: 0.000001,
  },
  {
    name: "durationMinutes",
    label: "Duration (minutes, optional)",
    type: "number",
    min: 0,
    max: 35791394,
    step: 1,
    hint: "Enter whole minutes. Leave blank if unknown.",
  },
  {
    name: "elevationGainMeters",
    label: "Elevation gain (meters, optional)",
    type: "number",
    min: 0,
    max: 9999999.999,
    step: 0.001,
    hint: "Leave blank if unknown.",
  },
];

function CreateRidePage(): ReactElement {
  const { user } = routeApi.useRouteContext();
  const navigate = routeApi.useNavigate();
  const queryClient = useQueryClient();

  const [values, setValues] = useState<RideFormValues>({
    title: "",
    startedAtLocal: "",
    distanceKm: "",
    durationMinutes: "",
    elevationGainMeters: "",
    notes: "",
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: createRide,
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["rides", user.id],
      });

      await navigate({
        to: AppRoutes.RIDES,
        search: { page: 1 },
        replace: true,
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (createMutation.isPending || createMutation.isSuccess) {
      return;
    }

    setValidationError(null);

    try {
      const input = toCreateRideInput(values, user.timezone);
      createMutation.mutate(input);
    } catch (error: unknown) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Check the ride details and try again.",
      );
    }
  }

  if (
    createMutation.error instanceof ApiError &&
    createMutation.error.status === 401
  ) {
    return <Navigate to={AppRoutes.LOGIN} replace />;
  }

  const errorMessage = validationError ?? createMutation.error?.message;

  return (
    <main className={styles.page}>
      <p className={styles.brand}>RideOps</p>

      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className={styles.title}>New ride</h1>
          </CardTitle>

          <CardDescription className={styles.description}>
            Record a manual ride. Title, start time, and distance are required.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit}>
            <fieldset
              className={styles.fieldset}
              disabled={createMutation.isPending}
            >
              <legend className={styles.status}>Ride details</legend>

              {fields.map((field) => {
                const hint =
                  field.name === "startedAtLocal"
                    ? `Enter the time in ${user.timezone}.`
                    : field.hint;

                return (
                  <div key={field.name} className={styles.field}>
                    <Label htmlFor={field.name}>{field.label}</Label>

                    <Input
                      className={styles.input}
                      id={field.name}
                      name={field.name}
                      type={field.type}
                      required={field.required}
                      maxLength={field.maxLength}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={values[field.name]}
                      aria-describedby={hint ? `${field.name}-hint` : undefined}
                      onChange={(event) => {
                        const value = event.target.value;

                        setValues((previous) => ({
                          ...previous,
                          [field.name]: value,
                        }));
                      }}
                    />

                    {hint && (
                      <p id={`${field.name}-hint`} className={styles.hint}>
                        {hint}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className={styles.field}>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  className={styles.textarea}
                  id="notes"
                  name="notes"
                  maxLength={5000}
                  value={values.notes}
                  onChange={(event) => {
                    const notes = event.target.value;
                    setValues((previous) => ({ ...previous, notes }));
                  }}
                />
              </div>

              <div className={styles.actions}>
                <Button
                  className={styles.button}
                  type="button"
                  variant="outline"
                  disabled={createMutation.isPending}
                  onClick={() =>
                    void navigate({
                      to: AppRoutes.RIDES,
                      search: { page: 1 },
                    })
                  }
                >
                  Cancel
                </Button>

                <Button
                  className={styles.button}
                  type="submit"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? "Saving…" : "Save ride"}
                </Button>
              </div>
            </fieldset>

            {errorMessage && (
              <Alert className={styles.error} variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <p className={styles.status} role="status">
              {createMutation.isPending ? "Saving your ride." : ""}
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

export { CreateRidePage };
