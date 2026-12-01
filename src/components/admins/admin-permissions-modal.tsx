"use client";

import { useState } from "react";
import { AlertCircle, KeyRound, Loader2, X } from "lucide-react";
import {
  AdminRoleBadge,
  AdminStatusBadge,
} from "@/components/admins/admin-badges";
import { PermissionMatrix } from "@/components/admins/permission-matrix";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useReplaceAdminPermissionsMutation } from "@/hooks/use-admins";
import { ApiError } from "@/lib/api/error";
import type { PermissionModuleGroup } from "@/lib/auth/permissions";
import type { AdminAccount } from "@/types/admin";
import type { PermissionKey } from "@/types/auth";

interface AdminPermissionsModalProps {
  admin: AdminAccount | null;
  permissionModules?: readonly PermissionModuleGroup[];
  onClose: () => void;
}

function AdminPermissionsBody({
  admin,
  permissionModules,
  onClose,
}: {
  admin: AdminAccount;
  permissionModules?: readonly PermissionModuleGroup[];
  onClose: () => void;
}) {
  const [selectedPermissions, setSelectedPermissions] = useState<
    PermissionKey[]
  >(() => [...(admin.permissions ?? [])]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const replaceMutation = useReplaceAdminPermissionsMutation();

  const initialSet = new Set(admin.permissions ?? []);
  const nextSet = new Set(selectedPermissions);
  const addedCount = selectedPermissions.filter((k) => !initialSet.has(k)).length;
  const removedCount = (admin.permissions ?? []).filter(
    (k) => !nextSet.has(k)
  ).length;
  const hasChanges = addedCount > 0 || removedCount > 0;

  const handleSave = async () => {
    setErrorMessage(null);
    try {
      await replaceMutation.mutateAsync({
        id: admin.id,
        input: { permissions: selectedPermissions },
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to update permissions right now.");
    }
  };

  return (
    <>
      <div className="max-h-[72vh] space-y-4 overflow-y-auto px-6 py-5">
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {admin.fullName}
            </p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {admin.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AdminRoleBadge role={admin.role} />
            <AdminStatusBadge status={admin.status} />
          </div>
        </div>

        <PermissionMatrix
          role={admin.role}
          value={selectedPermissions}
          onChange={setSelectedPermissions}
          modules={permissionModules}
          disabled={replaceMutation.isPending}
        />
      </div>

      <DialogFooter className="sm:justify-between">
        <span className="text-xs text-muted-foreground">
          {hasChanges
            ? `Pending: +${addedCount} added, -${removedCount} removed`
            : "No unsaved permission changes"}
        </span>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={replaceMutation.isPending}
            onClick={onClose}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          {admin.role !== "super_admin" ? (
            <Button
              type="button"
              disabled={replaceMutation.isPending || !hasChanges}
              onClick={handleSave}
              className="cursor-pointer"
            >
              {replaceMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                <>
                  <KeyRound className="size-4" aria-hidden="true" />
                  Save permissions
                </>
              )}
            </Button>
          ) : null}
        </div>
      </DialogFooter>
    </>
  );
}

export function AdminPermissionsModal({
  admin,
  permissionModules,
  onClose,
}: AdminPermissionsModalProps) {
  return (
    <Dialog
      open={admin !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-3xl">
        <DialogHeader>
          <div className="space-y-1 pr-2">
            <DialogTitle>Manage permissions</DialogTitle>
            <DialogDescription>
              Grant or revoke explicit module capabilities for this portal user.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close modal"
                className="cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            }
          />
        </DialogHeader>

        {admin ? (
          <AdminPermissionsBody
            key={`perms-${admin.id}-${admin.permissions.join(",")}`}
            admin={admin}
            permissionModules={permissionModules}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
