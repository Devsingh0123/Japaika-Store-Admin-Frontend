"use client";

import { Crown, KeyRound, Shield, ShieldCheck, UserCheck } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { ADMIN_ROLE_LABELS } from "@/lib/auth/rbac";
import type { AdminAccountStatus, AdminRole } from "@/types/api";
import { PERMISSION_KEYS } from "@/types/auth";

export function AdminRoleBadge({ role }: { role: AdminRole }) {
  const label = ADMIN_ROLE_LABELS[role] ?? role;

  if (role === "super_admin") {
    return (
      <Badge variant="brand">
        <Crown className="size-3" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  if (role === "admin") {
    return (
      <Badge variant="info">
        <Shield className="size-3" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge variant="secondary">
      <UserCheck className="size-3" aria-hidden="true" />
      {label}
    </Badge>
  );
}

export function AdminStatusBadge({ status }: { status: AdminAccountStatus }) {
  return status === "active" ? (
    <StatusBadge label="Active" tone="success" />
  ) : (
    <StatusBadge label="Suspended" tone="destructive" />
  );
}

export function AdminPermissionsBadge({
  role,
  count,
  totalCatalogCount = PERMISSION_KEYS.length,
}: {
  role: AdminRole;
  count: number;
  totalCatalogCount?: number;
}) {
  if (role === "super_admin") {
    return (
      <Badge variant="brand" className="tabular-nums">
        <ShieldCheck className="size-3" aria-hidden="true" />
        All ({totalCatalogCount}/{totalCatalogCount})
      </Badge>
    );
  }

  if (count === 0) {
    return (
      <Badge variant="warning" className="tabular-nums">
        <KeyRound className="size-3" aria-hidden="true" />
        0 assigned
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="tabular-nums">
      <KeyRound className="size-3 text-muted-foreground" aria-hidden="true" />
      {count}/{totalCatalogCount} permissions
    </Badge>
  );
}
