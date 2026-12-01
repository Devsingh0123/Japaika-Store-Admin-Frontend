"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import type { AdminRole } from "@/types/api";
import type { PermissionKey } from "@/types/auth";

interface RoleGateProps {
  allowedRoles?: readonly AdminRole[];
  requiredPermissions?: readonly PermissionKey[];
  anyPermissions?: readonly PermissionKey[];
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Declarative UI helper for role and explicit-permission-aware controls.
 * Never a substitute for backend enforcement in admin-backend.
 */
export function RoleGate({
  allowedRoles,
  requiredPermissions,
  anyPermissions,
  children,
  fallback = null,
}: RoleGateProps) {
  const { isAuthenticated, hasRole, hasAllPermissions, hasAnyPermission } =
    useAuth();

  if (!isAuthenticated) {
    return fallback;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return fallback;
  }

  if (
    requiredPermissions &&
    requiredPermissions.length > 0 &&
    !hasAllPermissions(requiredPermissions)
  ) {
    return fallback;
  }

  if (
    anyPermissions &&
    anyPermissions.length > 0 &&
    !hasAnyPermission(anyPermissions)
  ) {
    return fallback;
  }

  return children;
}
