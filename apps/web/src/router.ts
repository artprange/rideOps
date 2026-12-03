import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";

import { RouteStatus } from "@/components/RouteStatus";
import { AppRoutes } from "@/constants/routes";
import { requireSession } from "@/features/auth/require-session";
import { LoginPage } from "@/features/LoginPage";
import { RegisterPage } from "@/features/Register";
import { CreateRidePage } from "@/features/rides/CreateRidePage";
import { RidesPage } from "@/features/rides/RidesPage";
import type { RidesSearch } from "@/features/rides/RidesPage/types";
import { queryClient } from "@/query-client";
import { RideDetailsPage } from "./features/rides/RideDetailsPage";
import { EditRidePage } from "@/features/rides/EditRidePage";
import { rideQueryOptions } from "@/features/rides/queries";
const rootRoute = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: Outlet,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.HOME,
  beforeLoad: () => {
    throw redirect({
      to: AppRoutes.RIDES,
      search: { page: 1 },
      replace: true,
    });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.LOGIN,
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.REGISTER,
  component: RegisterPage,
});

const ridesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.RIDES,
  validateSearch: (search: Record<string, unknown>): RidesSearch => {
    const candidate =
      typeof search.page === "string" || typeof search.page === "number"
        ? Number(search.page)
        : 1;

    return {
      page:
        Number.isInteger(candidate) && candidate >= 1 && candidate <= 1_000_000
          ? candidate
          : 1,
    };
  },
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  pendingComponent: RouteStatus,
  errorComponent: RouteStatus,
  component: RidesPage,
});

const createRideRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.NEW_RIDE,
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  pendingComponent: RouteStatus,
  errorComponent: RouteStatus,
  component: CreateRidePage,
});
const rideDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.RIDE_DETAILS,
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  pendingComponent: RouteStatus,
  errorComponent: RouteStatus,
  component: RideDetailsPage,
});
const editRideRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.EDIT_RIDE,
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  loader: ({ context, params }) =>
    context.queryClient.fetchQuery(
      rideQueryOptions(context.user.id, params.rideId),
    ),
  remountDeps: ({ params }) => params.rideId,
  pendingComponent: RouteStatus,
  errorComponent: RouteStatus,
  component: EditRidePage,
});

const router = createRouter({
  routeTree: rootRoute.addChildren([
    indexRoute,
    loginRoute,
    registerRoute,
    ridesRoute,
    createRideRoute,
    rideDetailsRoute,
    editRideRoute,
  ]),
  context: { queryClient },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
