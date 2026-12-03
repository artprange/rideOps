import type { RideResponse } from "@rideops/shared";

type DeleteRideDialogProps = {
  userId: string;
  ride: Pick<RideResponse, "id" | "title">;
  iconOnly?: boolean;
};

export type { DeleteRideDialogProps };
