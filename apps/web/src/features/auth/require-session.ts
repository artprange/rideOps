import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { AppRoutes } from "@/constants/routes";
import { sessionQueryOptions } from "./auth";

async function requireSession(queryClient: QueryClient) {
  const user = await queryClient.fetchQuery(sessionQueryOptions);

  if (user === null) {
    await queryClient.cancelQueries({ queryKey: ["rides"] });
    queryClient.removeQueries({ queryKey: ["rides"] });

    throw redirect({
      to: AppRoutes.LOGIN,
      replace: true,
    });
  }

  return { user };
}

export { requireSession };
