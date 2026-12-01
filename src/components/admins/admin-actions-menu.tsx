"use client";

import {
  Ban,
  CheckCircle2,
  KeyRound,
  LogOut,
  MoreHorizontal,
  Pencil,
  Shield,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AdminAccount } from "@/types/admin";

interface AdminActionsMenuProps {
  admin: AdminAccount;
  isSelf: boolean;
  onEdit: (admin: AdminAccount) => void;
  onEditPermissions: (admin: AdminAccount) => void;
  onResetPassword: (admin: AdminAccount) => void;
  onToggleStatus: (admin: AdminAccount) => void;
  onRevokeSessions: (admin: AdminAccount) => void;
  onDelete: (admin: AdminAccount) => void;
}

export function AdminActionsMenu({
  admin,
  isSelf,
  onEdit,
  onEditPermissions,
  onResetPassword,
  onToggleStatus,
  onRevokeSessions,
  onDelete,
}: AdminActionsMenuProps) {
  const isSuperAdminAccount = admin.role === "super_admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${admin.fullName}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(admin)}>
          <Pencil
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          Edit profile &amp; role
        </DropdownMenuItem>

        {!isSuperAdminAccount ? (
          <DropdownMenuItem onClick={() => onEditPermissions(admin)}>
            <Shield
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Manage permissions
          </DropdownMenuItem>
        ) : null}

        {!isSelf ? (
          <DropdownMenuItem onClick={() => onResetPassword(admin)}>
            <KeyRound
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Reset password
          </DropdownMenuItem>
        ) : null}

        {admin.activeSessionCount > 0 ? (
          <DropdownMenuItem onClick={() => onRevokeSessions(admin)}>
            <LogOut
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Revoke sessions ({admin.activeSessionCount})
          </DropdownMenuItem>
        ) : null}

        {!isSelf ? (
          <>
            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={() => onToggleStatus(admin)}>
              {admin.status === "active" ? (
                <>
                  <Ban className="size-3.5 text-warning" aria-hidden="true" />
                  Suspend account
                </>
              ) : (
                <>
                  <CheckCircle2
                    className="size-3.5 text-success"
                    aria-hidden="true"
                  />
                  Activate account
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(admin)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete account
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
