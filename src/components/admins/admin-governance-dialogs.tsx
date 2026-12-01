"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  useDeleteAdminMutation,
  useRevokeAdminSessionsMutation,
  useUpdateAdminStatusMutation,
} from "@/hooks/use-admins";
import { ApiError } from "@/lib/api/error";
import type { AdminAccount } from "@/types/admin";

interface AdminDialogBaseProps {
  admin: AdminAccount | null;
  onClose: () => void;
}

export function AdminStatusConfirmDialog({
  admin,
  onClose,
}: AdminDialogBaseProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mutation = useUpdateAdminStatusMutation();

  const nextStatus = admin?.status === "active" ? "suspended" : "active";
  const isSuspending = nextStatus === "suspended";

  const handleOpenChange = (open: boolean) => {
    if (!open && !mutation.isPending) {
      setErrorMessage(null);
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (!admin) return;
    setErrorMessage(null);
    try {
      await mutation.mutateAsync({
        id: admin.id,
        input: { status: nextStatus },
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to update this account status right now.");
    }
  };

  return (
    <ConfirmDialog
      open={admin !== null}
      onOpenChange={handleOpenChange}
      title={
        isSuspending
          ? `Suspend "${admin?.fullName ?? ""}"?`
          : `Activate "${admin?.fullName ?? ""}"?`
      }
      description={
        isSuspending
          ? "Suspending this account immediately blocks portal login and revokes all of its active refresh sessions."
          : "Re-activating this account allows the user to sign in again with their assigned role and permissions."
      }
      confirmLabel={isSuspending ? "Suspend account" : "Activate account"}
      pendingLabel={isSuspending ? "Suspending..." : "Activating..."}
      variant={isSuspending ? "destructive" : "default"}
      pending={mutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}

export function RevokeSessionsDialog({ admin, onClose }: AdminDialogBaseProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mutation = useRevokeAdminSessionsMutation();

  const handleOpenChange = (open: boolean) => {
    if (!open && !mutation.isPending) {
      setErrorMessage(null);
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (!admin) return;
    setErrorMessage(null);
    try {
      await mutation.mutateAsync(admin.id);
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to revoke sessions right now.");
    }
  };

  return (
    <ConfirmDialog
      open={admin !== null}
      onOpenChange={handleOpenChange}
      title={`Revoke sessions for "${admin?.fullName ?? ""}"?`}
      description={`This signs out all ${admin?.activeSessionCount ?? 0} active refresh session${(admin?.activeSessionCount ?? 0) === 1 ? "" : "s"} for this account across all devices.`}
      confirmLabel="Revoke sessions"
      pendingLabel="Revoking..."
      variant="default"
      pending={mutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}

export function DeleteAdminDialog({ admin, onClose }: AdminDialogBaseProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mutation = useDeleteAdminMutation();

  const handleOpenChange = (open: boolean) => {
    if (!open && !mutation.isPending) {
      setErrorMessage(null);
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (!admin) return;
    setErrorMessage(null);
    try {
      await mutation.mutateAsync(admin.id);
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to delete this admin account right now.");
    }
  };

  return (
    <ConfirmDialog
      open={admin !== null}
      onOpenChange={handleOpenChange}
      title={`Delete "${admin?.fullName ?? ""}"?`}
      description="This soft-deletes the admin account and revokes all of its active sessions. Historical audit references remain intact."
      confirmLabel="Delete account"
      pendingLabel="Deleting..."
      variant="destructive"
      pending={mutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}
