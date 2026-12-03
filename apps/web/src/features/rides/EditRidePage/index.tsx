import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import type { UpdateRideInput } from "@rideops/shared";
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

import { updateRide } from "../api";
import { toRideEditValues, toUpdateRideInput } from "../edit";
import { rideQueryOptions } from "../queries";
import { editRidePageStyles as styles } from "./styles";
import type { RideEditField, RideEditValues } from "./types";

const routeApi = getRouteApi("/rides/$rideId/edit");

const fields: ReadonlyArray<RideEditField> = [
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
    step: 0.001,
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
    label: "Duration: whole minutes (optional)",
    type: "number",
    min: 0,
    max: 35791394,
    step: 1,
    hint: "Leave both duration fields blank if the duration is unknown.",
  },
  {
    name: "durationSeconds",
    label: "Duration: remaining seconds (optional)",
    type: "number",
    min: 0,
    max: 59,
    step: 1,
    hint: "For 45 minutes and 30 seconds, enter 45 above and 30 here.",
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

function EditRidePage(): ReactElement {
  const { user } = routeApi.useRouteContext();
  const loadedRide = routeApi.useLoaderData();
  const navigate = routeApi.useNavigate();
  const queryClient = useQueryClient();

  const [initial] = useState(() => ({
    ride: loadedRide,
    timezone: user.timezone,
    values: toRideEditValues(loadedRide, user.timezone),
  }));

  const [values, setValues] = useState<RideEditValues>(initial.values);
  const [validationError, setValidationError] = useState<string | null>(null);

  const hasChanges = Object.entries(values).some(
    ([key, value]) => value !== initial.values[key as keyof RideEditValues],
  );

  const updateMutation = useMutation({
    mutationFn: (input: UpdateRideInput) => updateRide(initial.ride.id, input),
    retry: false,
    onSuccess: async (updatedRide) => {
      await queryClient.cancelQueries({
        queryKey: ["rides", user.id],
      });

      queryClient.setQueryData(
        rideQueryOptions(user.id, updatedRide.id).queryKey,
        updatedRide,
      );

      await queryClient.invalidateQueries({
        queryKey: ["rides", user.id, "list"],
      });

      await navigate({
        to: AppRoutes.RIDE_DETAILS,
        params: { rideId: updatedRide.id },
        replace: true,
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (updateMutation.isPending || updateMutation.isSuccess) {
      return;
    }

    setValidationError(null);

    try {
      const changes = toUpdateRideInput(values, initial.ride, initial.timezone);

      if (Object.keys(changes).length === 0) {
        setValidationError("There are no changes to save.");
        return;
      }

      updateMutation.mutate(changes);
    } catch (error: unknown) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Check the ride details and try again.",
      );
    }
  }

  if (
    updateMutation.error instanceof ApiError &&
    updateMutation.error.status === 401
  ) {
    return <Navigate to={AppRoutes.LOGIN} replace />;
  }

  const errorMessage = validationError ?? updateMutation.error?.message;

  return (
    <main className={styles.page}>
      <p className={styles.brand}>RideOps</p>

      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className={styles.title}>Edit ride</h1>
          </CardTitle>

          <CardDescription className={styles.description}>
            Update your ride details. Only changed fields will be saved.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit}>
            <fieldset
              className={styles.fieldset}
              disabled={updateMutation.isPending}
            >
              <legend className={styles.status}>Ride details</legend>

              {fields.map((field) => {
                const hint =
                  field.name === "startedAtLocal"
                    ? `Enter the time in ${initial.timezone}.`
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
                  disabled={updateMutation.isPending}
                  onClick={() =>
                    void navigate({
                      to: AppRoutes.RIDE_DETAILS,
                      params: { rideId: initial.ride.id },
                    })
                  }
                >
                  Cancel
                </Button>

                <Button
                  className={styles.button}
                  type="submit"
                  disabled={!hasChanges || updateMutation.isPending}
                >
                  {updateMutation.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </fieldset>

            {errorMessage && (
              <Alert className={styles.error} variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <p className={styles.status} role="status">
              {updateMutation.isPending ? "Saving your changes." : ""}
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

export { EditRidePage };
