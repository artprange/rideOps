import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AppRoutes } from "@/constants/routes";
import { ApiError } from "@/lib/api";

import { deleteRide } from "../api";
import { rideQueryOptions } from "../queries";
import { deleteRideDialogStyles as styles } from "./styles";
import type { DeleteRideDialogProps } from "./types";

function DeleteRideDialog({
  userId,
  ride,
  iconOnly = false,
}: DeleteRideDialogProps): ReactElement {
  const [open, setOpen] = useState(false);
  const submitting = useRef(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const deleteMutation = useMutation({
    mutationFn: () => deleteRide(ride.id),
    retry: false,
    onSuccess: async () => {
      await queryClient.cancelQueries({
        queryKey: ["rides", userId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rides", userId, "list"],
        refetchType: "active",
      });

      await navigate({
        to: AppRoutes.RIDES,
        search: { page: 1 },
        replace: true,
      });

      queryClient.removeQueries({
        queryKey: rideQueryOptions(userId, ride.id).queryKey,
        exact: true,
      });
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  const busy = deleteMutation.isPending || deleteMutation.isSuccess;

  function handleOpenChange(nextOpen: boolean): void {
    if (submitting.current || busy) {
      return;
    }

    deleteMutation.reset();
    setOpen(nextOpen);
  }

  function handleDelete(): void {
    if (submitting.current || busy) {
      return;
    }

    submitting.current = true;
    deleteMutation.mutate();
  }

  if (
    deleteMutation.error instanceof ApiError &&
    deleteMutation.error.status === 401
  ) {
    return <Navigate to={AppRoutes.LOGIN} replace />;
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button
          className={iconOnly ? styles.iconButton : styles.button}
          type="button"
          variant={iconOnly ? "ghost" : "destructive"}
          size={iconOnly ? "icon" : "default"}
          aria-label={iconOnly ? `Delete ride: ${ride.title}` : undefined}
          title={iconOnly ? "Delete ride" : undefined}
        >
          <Trash2 aria-hidden="true" />
          {!iconOnly && "Delete ride"}
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent
        onEscapeKeyDown={(event) => {
          if (submitting.current || busy) {
            event.preventDefault();
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this ride?</AlertDialogTitle>

          <AlertDialogDescription className={styles.description}>
            You are about to permanently delete{" "}
            <span className={styles.rideTitle}>{ride.title}</span>. This action
            cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {deleteMutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{deleteMutation.error.message}</AlertDescription>
          </Alert>
        )}

        <p className={styles.status} role="status">
          {busy ? "Deleting your ride." : ""}
        </p>

        <AlertDialogFooter>
          <AlertDialogCancel className={styles.button} disabled={busy}>
            Cancel
          </AlertDialogCancel>

          <Button
            className={styles.button}
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={handleDelete}
          >
            {busy ? "Deleting…" : "Delete ride"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { DeleteRideDialog };
