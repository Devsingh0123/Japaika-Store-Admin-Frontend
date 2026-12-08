import type { AdminRole } from "@/types/api";
import type { AdminUser, PermissionKey } from "@/types/auth";

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  employee: "Employee",
};

export const ADMIN_ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin:
    "Unrestricted platform governance, admin accounts, permissions, and full store operations.",
  admin:
    "Delegated administrator governed strictly by explicitly assigned module permissions.",
  employee:
    "Operational team member governed strictly by explicitly assigned task permissions.",
};

export type AdminModuleKey =
  | "dashboard"
  | "categories"
  | "products"
  | "inventory"
  | "banners"
  | "coupons"
  | "shipping"
  | "orders"
  | "invoices"
  | "payments"
  | "users"
  | "legal"
  | "faqs"
  | "reviews"
  | "admin_accounts";

export interface ModulePermissionRule {
  roles?: readonly AdminRole[];
  anyPermissions?: readonly PermissionKey[];
}

export const MODULE_ACCESS_RULES: Record<AdminModuleKey, ModulePermissionRule> =
  {
    dashboard: {
      roles: ["super_admin", "admin", "employee"],
    },
    categories: {
      anyPermissions: [
        "categories:read",
        "categories:create",
        "categories:update",
        "categories:delete",
      ],
    },
    products: {
      anyPermissions: [
        "products:read",
        "products:create",
        "products:update",
        "products:publish",
        "products:media:manage",
        "products:delete",
      ],
    },
    inventory: {
      anyPermissions: ["inventory:update"],
    },
    banners: {
      anyPermissions: [
        "banners:read",
        "banners:create",
        "banners:update",
        "banners:delete",
      ],
    },
    coupons: {
      anyPermissions: [
        "coupons:read",
        "coupons:create",
        "coupons:update",
        "coupons:delete",
      ],
    },
    shipping: {
      anyPermissions: ["shipping:read", "shipping:update"],
    },
    orders: {
      anyPermissions: [
        "orders:read",
        "orders:invoice:read",
        "orders:status:update",
        "orders:tracking:update",
        "orders:payment:update",
        "orders:cancel",
        "orders:refund",
      ],
    },
    invoices: {
      anyPermissions: ["orders:invoice:read"],
    },
    payments: {
      anyPermissions: ["orders:payment:update", "orders:refund"],
    },
    users: {
      anyPermissions: ["users:read", "users:update", "users:block"],
    },
    legal: {
      anyPermissions: [
        "legal:read",
        "legal:create",
        "legal:update",
        "legal:publish",
        "legal:delete",
      ],
    },
    faqs: {
      anyPermissions: [
        "faqs:read",
        "faqs:create",
        "faqs:update",
        "faqs:publish",
        "faqs:delete",
      ],
    },
    reviews: {
      anyPermissions: [
        "reviews:read",
        "reviews:create",
        "reviews:update",
        "reviews:moderate",
        "reviews:delete",
      ],
    },
    admin_accounts: {
      roles: ["super_admin"],
    },
  };

export function hasAnyRole(
  role: AdminRole | null | undefined,
  allowedRoles: readonly AdminRole[]
): boolean {
  if (!role) {
    return false;
  }
  return allowedRoles.includes(role);
}

export function hasRole(
  admin: Pick<AdminUser, "role"> | null | undefined,
  allowedRoles: readonly AdminRole[]
): boolean {
  return hasAnyRole(admin?.role, allowedRoles);
}

export function isSuperAdmin(
  admin: Pick<AdminUser, "role"> | null | undefined
): boolean {
  return admin?.role === "super_admin";
}

export function hasPermission(
  admin: Pick<AdminUser, "role" | "permissions" | "status"> | null | undefined,
  permission: PermissionKey
): boolean {
  if (!admin || admin.status !== "active") {
    return false;
  }
  if (admin.role === "super_admin") {
    return true;
  }
  return Array.isArray(admin.permissions)
    ? admin.permissions.includes(permission)
    : false;
}

export function hasAnyPermission(
  admin: Pick<AdminUser, "role" | "permissions" | "status"> | null | undefined,
  permissions: readonly PermissionKey[]
): boolean {
  if (!admin || admin.status !== "active") {
    return false;
  }
  if (admin.role === "super_admin") {
    return true;
  }
  if (permissions.length === 0) {
    return true;
  }
  const granted = new Set(admin.permissions ?? []);
  return permissions.some((key) => granted.has(key));
}

export function hasAllPermissions(
  admin: Pick<AdminUser, "role" | "permissions" | "status"> | null | undefined,
  permissions: readonly PermissionKey[]
): boolean {
  if (!admin || admin.status !== "active") {
    return false;
  }
  if (admin.role === "super_admin") {
    return true;
  }
  const granted = new Set(admin.permissions ?? []);
  return permissions.every((key) => granted.has(key));
}

export function canAccessModule(
  admin: Pick<AdminUser, "role" | "permissions" | "status"> | null | undefined,
  moduleKey: AdminModuleKey
): boolean {
  if (!admin || admin.status !== "active") {
    return false;
  }
  if (admin.role === "super_admin") {
    return true;
  }
  const rule = MODULE_ACCESS_RULES[moduleKey];
  if (rule.roles && !hasRole(admin, rule.roles)) {
    return false;
  }
  if (rule.anyPermissions && !hasAnyPermission(admin, rule.anyPermissions)) {
    return false;
  }
  return true;
}

/**
 * Validates post-login redirect paths to prevent open redirects or login loops.
 */
export function getSafeReturnPath(
  nextPath: string | null | undefined,
  fallback = "/"
): string {
  if (!nextPath) {
    return fallback;
  }

  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  if (trimmed === "/login" || trimmed.startsWith("/login?")) {
    return fallback;
  }

  return trimmed;
}
