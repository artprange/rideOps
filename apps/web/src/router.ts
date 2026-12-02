import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";

import App from "./App";
import { AppRoutes } from "./constants/routes";
import { LoginPage } from "./features/LoginPage";

import { queryClient } from "./query-client";
import { RegisterPage } from "./features/Register";

const rootRoute = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: Outlet,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: AppRoutes.HOME,
  component: App,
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

const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, loginRoute, registerRoute]),
  context: { queryClient },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
