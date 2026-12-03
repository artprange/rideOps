import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { routeStatusStyles as styles } from "./styles";
import type { RouteStatusProps } from "./types";

function RouteStatus({ error }: RouteStatusProps) {
  const hasError = error !== undefined;

  return (
    <main className={styles.page}>
      <Card className={styles.card} role={hasError ? "alert" : "status"}>
        <CardHeader>
          <CardTitle>
            <h1 className={styles.title}>
              {hasError ? "Unable to open this page" : "Loading RideOps…"}
            </h1>
          </CardTitle>
        </CardHeader>

        <CardContent className={styles.content}>
          <p className={styles.message}>
            {hasError
              ? "Check your connection and try again."
              : "Checking your session."}
          </p>

          {hasError && (
            <Button
              className={styles.button}
              type="button"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

export { RouteStatus };
