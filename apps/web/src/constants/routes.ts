const AppRoutes = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  RIDES: "/rides",
  NEW_RIDE: "/rides/new",
  RIDE_DETAILS: "/rides/$rideId",
  EDIT_RIDE: "/rides/$rideId/edit",
} as const;

export { AppRoutes };
