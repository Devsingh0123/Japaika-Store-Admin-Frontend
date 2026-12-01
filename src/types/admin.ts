import type { AdminAccountStatus, AdminRole, PaginationMeta } from "@/types/api";
import type { AdminUser, PermissionKey } from "@/types/auth";
import type { PermissionModuleGroup } from "@/lib/auth/permissions";

export interface AdminAccount extends AdminUser {
  activeSessionCount: number;
  updatedAt: string | null;
}

export interface AdminSummary {
  totalAdmins: number;
  byStatus: Record<AdminAccountStatus, number>;
  byRole: Record<AdminRole, number>;
}

export type AdminSortBy =
  | "createdAt"
  | "updatedAt"
  | "lastLoginAt"
  | "fullName"
  | "email"
  | "role"
  | "status";

export type AdminSortOrder = "asc" | "desc";

export interface AdminListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: AdminRole;
  status?: AdminAccountStatus;
  permission?: PermissionKey | string;
  sortBy?: AdminSortBy;
  sortOrder?: AdminSortOrder;
}

export interface AdminListData {
  items: AdminAccount[];
  pagination: PaginationMeta;
}

export interface AdminSummaryData {
  summary: AdminSummary;
}

export interface AdminItemData {
  admin: AdminAccount;
}

export interface AdminPermissionsCatalogData {
  modules: PermissionModuleGroup[];
  keys: PermissionKey[];
}

export interface AdminStatusMutationData {
  admin: AdminAccount;
  revokedSessionsCount: number;
}

export interface AdminResetPasswordData {
  admin: AdminAccount;
  revokedSessionsCount: number;
}

export interface AdminRevokeSessionsData {
  adminId: string;
  revokedSessionsCount: number;
}

export interface DeleteAdminData {
  id: string;
  deleted: boolean;
  revokedSessionsCount: number;
}

export interface CreateAdminInput {
  email: string;
  fullName: string;
  password: string;
  role: AdminRole;
  status: AdminAccountStatus;
  permissions?: PermissionKey[];
}

export interface UpdateAdminInput {
  fullName?: string;
  role?: AdminRole;
  permissions?: PermissionKey[];
}

export interface ReplacePermissionsInput {
  permissions: PermissionKey[];
}

export interface UpdateAdminStatusInput {
  status: AdminAccountStatus;
}

export interface ResetAdminPasswordInput {
  password: string;
}
