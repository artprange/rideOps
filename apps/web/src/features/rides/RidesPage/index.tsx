import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link, Navigate } from "@tanstack/react-router";
import { Pencil } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AppRoutes } from "@/constants/routes";
import { ApiError } from "@/lib/api";

import { ridesPageSize, ridesQueryOptions } from "../queries";
import { DeleteRideDialog } from "../DeleteRideDialog";
import { ridesPageStyles as styles } from "./styles";

const routeApi = getRouteApi("/rides");

function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "Not available";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;

  return `${hours}h ${minutes}m ${remainder}s`;
}

function RidesPage(): ReactElement {
  const { user } = routeApi.useRouteContext();
  const { page } = routeApi.useSearch();
  const navigate = routeApi.useNavigate();

  const ridesQuery = useQuery(ridesQueryOptions(user.id, page));

  const dateFormatter = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: user.timezone,
  });

  const numberFormatter = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  });

  if (ridesQuery.error instanceof ApiError && ridesQuery.error.status === 401) {
    return <Navigate to={AppRoutes.LOGIN} replace />;
  }

  const canGoNext =
    ridesQuery.isSuccess &&
    ridesQuery.data.items.length === ridesPageSize &&
    page < 1_000_000;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.brand}>RideOps</p>
          <h1 className={styles.title}>Your rides</h1>
          <p className={styles.description}>
            Your private cycling journal. Dates shown in {user.timezone}.
          </p>
        </div>

        <Button className={styles.button} asChild>
          <Link to={AppRoutes.NEW_RIDE}>New ride</Link>
        </Button>
      </header>

      {ridesQuery.isPending && (
        <Card className={styles.state} role="status">
          <CardContent className={styles.stateContent}>
            Loading your rides…
          </CardContent>
        </Card>
      )}

      {ridesQuery.isError && (
        <Alert className={styles.state} variant="destructive">
          <AlertTitle>Could not load your rides</AlertTitle>
          <AlertDescription>
            <p>{ridesQuery.error.message}</p>
            <div className={styles.retry}>
              <Button
                className={styles.button}
                variant="outline"
                type="button"
                disabled={ridesQuery.isFetching}
                onClick={() => void ridesQuery.refetch()}
              >
                {ridesQuery.isFetching ? "Retrying…" : "Try again"}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {ridesQuery.isSuccess && (
        <>
          {ridesQuery.data.items.length === 0 ? (
            <Card className={styles.state} role="status">
              <CardContent className={styles.stateContent}>
                {page === 1
                  ? "You haven't recorded any rides yet."
                  : "There are no rides on this page. Go back to the previous page."}
              </CardContent>
            </Card>
          ) : (
            <ul className={styles.list} aria-label="Your rides">
              {ridesQuery.data.items.map((ride) => (
                <li key={ride.id}>
                  <Card className={styles.card}>
                    <CardHeader>
                      <CardTitle className={styles.cardTitle}>
                        <h2 className={styles.rideTitle}>
                          <Link
                            className={styles.rideLink}
                            to={AppRoutes.RIDE_DETAILS}
                            params={{ rideId: ride.id }}
                          >
                            {ride.title}
                          </Link>
                        </h2>
                      </CardTitle>

                      <CardDescription>
                        <time dateTime={ride.startedAt}>
                          {dateFormatter.format(new Date(ride.startedAt))}
                        </time>
                        {" · "}
                        {ride.source === "MANUAL"
                          ? "Manual ride"
                          : "GPX import"}
                      </CardDescription>

                      <CardAction className={styles.cardActions}>
                        <Button
                          className={styles.editButton}
                          variant="ghost"
                          size="icon"
                          asChild
                        >
                          <Link
                            to={AppRoutes.EDIT_RIDE}
                            params={{ rideId: ride.id }}
                            aria-label={`Edit ride: ${ride.title}`}
                            title="Edit ride"
                          >
                            <Pencil aria-hidden="true" />
                          </Link>
                        </Button>
                        <DeleteRideDialog
                          userId={user.id}
                          ride={ride}
                          iconOnly
                        />
                      </CardAction>
                    </CardHeader>

                    <CardContent>
                      <dl className={styles.metrics}>
                        <div>
                          <dt className={styles.metricLabel}>Distance</dt>
                          <dd className={styles.metricValue}>
                            {numberFormatter.format(ride.distanceMeters / 1000)}{" "}
                            km
                          </dd>
                        </div>

                        <div>
                          <dt className={styles.metricLabel}>Duration</dt>
                          <dd className={styles.metricValue}>
                            {formatDuration(ride.elapsedSeconds)}
                          </dd>
                        </div>

                        <div>
                          <dt className={styles.metricLabel}>Elevation gain</dt>
                          <dd className={styles.metricValue}>
                            {ride.elevationGainMeters === null
                              ? "Not available"
                              : `${numberFormatter.format(
                                  ride.elevationGainMeters,
                                )} m`}
                          </dd>
                        </div>
                      </dl>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <nav className={styles.pagination} aria-label="Ride pagination">
        <Button
          className={styles.button}
          variant="outline"
          type="button"
          disabled={page === 1 || ridesQuery.isFetching}
          onClick={() => void navigate({ search: { page: page - 1 } })}
        >
          Previous
        </Button>

        <span className={styles.pageNumber}>Page {page}</span>

        <Button
          className={styles.button}
          variant="outline"
          type="button"
          disabled={!canGoNext || ridesQuery.isFetching}
          onClick={() => void navigate({ search: { page: page + 1 } })}
        >
          Next
        </Button>
      </nav>
    </main>
  );
}

export { RidesPage };
