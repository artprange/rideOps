import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link, Navigate } from "@tanstack/react-router";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AppRoutes } from "@/constants/routes";
import { ApiError } from "@/lib/api";

import { formatDuration } from "../format";
import { rideQueryOptions } from "../queries";
import { rideDetailsPageStyles as styles } from "./styles";
import type { RideMetric } from "./types";
import { DeleteRideDialog } from "../DeleteRideDialog";

const routeApi = getRouteApi("/rides/$rideId");

function RideDetailsPage(): ReactElement {
  const { user } = routeApi.useRouteContext();
  const { rideId } = routeApi.useParams();

  const rideQuery = useQuery(rideQueryOptions(user.id, rideId));

  if (rideQuery.error instanceof ApiError && rideQuery.error.status === 401) {
    return <Navigate to={AppRoutes.LOGIN} replace />;
  }

  const unavailable =
    rideQuery.error instanceof ApiError &&
    [400, 404].includes(rideQuery.error.status);

  const dateFormatter = new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: user.timezone,
  });

  const distanceFormatter = new Intl.NumberFormat("en", {
    maximumFractionDigits: 6,
  });

  const elevationFormatter = new Intl.NumberFormat("en", {
    maximumFractionDigits: 3,
  });

  const ride = rideQuery.data;

  const metrics: RideMetric[] = ride
    ? [
        {
          label: "Distance",
          value: `${distanceFormatter.format(ride.distanceMeters / 1000)} km`,
        },
        {
          label: "Duration",
          value: formatDuration(ride.elapsedSeconds),
        },
        {
          label: "Elevation gain",
          value:
            ride.elevationGainMeters === null
              ? "Not available"
              : `${elevationFormatter.format(ride.elevationGainMeters)} m`,
        },
      ]
    : [];

  return (
    <main className={styles.page}>
      <nav className={styles.navigation} aria-label="Ride navigation">
        <Button className={styles.button} variant="outline" asChild>
          <Link to={AppRoutes.RIDES} search={{ page: 1 }}>
            Back to rides
          </Link>
        </Button>

        {rideQuery.isSuccess && (
          <div className={styles.actions}>
            <Button className={styles.button} asChild>
              <Link
                to={AppRoutes.EDIT_RIDE}
                params={{ rideId: rideQuery.data.id }}
              >
                Edit ride
              </Link>
            </Button>

            <DeleteRideDialog
              key={rideQuery.data.id}
              userId={user.id}
              ride={rideQuery.data}
            />
          </div>
        )}
      </nav>

      {rideQuery.isPending && (
        <Card role="status">
          <CardContent className={styles.muted}>Loading ride…</CardContent>
        </Card>
      )}

      {rideQuery.isError && (
        <Alert variant="destructive">
          <AlertTitle>
            {unavailable ? "Ride not found" : "Could not load this ride"}
          </AlertTitle>

          <AlertDescription>
            <p>
              {unavailable
                ? "This ride is unavailable. Return to your rides list."
                : rideQuery.error.message}
            </p>

            {!unavailable && (
              <div className={styles.retry}>
                <Button
                  className={styles.button}
                  variant="outline"
                  type="button"
                  disabled={rideQuery.isFetching}
                  onClick={() => void rideQuery.refetch()}
                >
                  {rideQuery.isFetching ? "Retrying…" : "Try again"}
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {rideQuery.isSuccess && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h1 className={styles.title}>{rideQuery.data.title}</h1>
            </CardTitle>

            <CardDescription className={styles.description}>
              <time dateTime={rideQuery.data.startedAt}>
                {dateFormatter.format(new Date(rideQuery.data.startedAt))}
              </time>
              {" · "}
              {user.timezone}
            </CardDescription>
          </CardHeader>

          <CardContent className={styles.content}>
            <dl className={styles.metrics}>
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <dt className={styles.metricLabel}>{metric.label}</dt>
                  <dd className={styles.metricValue}>{metric.value}</dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="ride-source">
              <h2 id="ride-source" className={styles.sectionTitle}>
                Source
              </h2>
              <p className={styles.muted}>
                {rideQuery.data.source === "MANUAL"
                  ? "Manual ride. Measurements were entered by you."
                  : "Imported from a GPX file."}
              </p>
            </section>

            <section aria-labelledby="ride-notes">
              <h2 id="ride-notes" className={styles.sectionTitle}>
                Notes
              </h2>
              <p className={styles.notes}>
                {rideQuery.data.notes ?? "No notes added."}
              </p>
            </section>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

export { RideDetailsPage };
