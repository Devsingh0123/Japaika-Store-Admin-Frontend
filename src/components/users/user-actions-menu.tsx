"use client";

import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Copy,
  Eye,
  MoreHorizontal,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CustomerListItem } from "@/types/user";

interface UserActionsMenuProps {
  user: CustomerListItem;
  canUpdate: boolean;
  canBlock: boolean;
  onEdit: (user: CustomerListItem) => void;
  onBlock: (user: CustomerListItem) => void;
  onUnblock: (user: CustomerListItem) => void;
}

export function UserActionsMenu({
  user,
  canUpdate,
  canBlock,
  onEdit,
  onBlock,
  onUnblock,
}: UserActionsMenuProps) {
  const router = useRouter();
  const displayName = user.fullName || user.email;

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}.`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${displayName}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/users/${user.id}`)}>
          <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
          View profile &amp; orders
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => handleCopy(user.email, "Email")}>
          <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Copy email
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => handleCopy(user.id, "User ID")}>
          <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Copy user ID
        </DropdownMenuItem>

        {canUpdate ? (
          <DropdownMenuItem onClick={() => onEdit(user)}>
            <Pencil
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Edit contact details
          </DropdownMenuItem>
        ) : null}

        {canBlock ? (
          <>
            <DropdownMenuSeparator />
            {user.status === "active" ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onBlock(user)}
              >
                <Ban className="size-3.5" aria-hidden="true" />
                Block account
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onUnblock(user)}>
                <CheckCircle2
                  className="size-3.5 text-success"
                  aria-hidden="true"
                />
                Unblock account
              </DropdownMenuItem>
            )}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
