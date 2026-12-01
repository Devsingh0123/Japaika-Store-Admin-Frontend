import { apiClient } from "@/lib/api/client";
import type {
  AdminAccount,
  AdminItemData,
  AdminListData,
  AdminListQuery,
  AdminPermissionsCatalogData,
  AdminResetPasswordData,
  AdminRevokeSessionsData,
  AdminStatusMutationData,
  AdminSummary,
  AdminSummaryData,
  CreateAdminInput,
  DeleteAdminData,
  ReplacePermissionsInput,
  ResetAdminPasswordInput,
  UpdateAdminInput,
  UpdateAdminStatusInput,
} from "@/types/admin";
import type { ApiSuccessResponse } from "@/types/api";

export async function getPermissionsCatalog(): Promise<AdminPermissionsCatalogData> {
  const response = await apiClient.get<
    ApiSuccessResponse<AdminPermissionsCatalogData>
  >("/admins/permissions");
  return response.data.data;
}

export async function getAdminsSummary(): Promise<AdminSummary> {
  const response = await apiClient.get<ApiSuccessResponse<AdminSummaryData>>(
    "/admins/summary"
  );
  return response.data.data.summary;
}

export async function listAdmins(
  query: AdminListQuery = {}
): Promise<AdminListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.role) params.role = query.role;
  if (query.status) params.status = query.status;
  if (query.permission) params.permission = query.permission;
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<AdminListData>>(
    "/admins",
    { params }
  );
  return response.data.data;
}

export async function getAdminById(id: string): Promise<AdminAccount> {
  const response = await apiClient.get<ApiSuccessResponse<AdminItemData>>(
    `/admins/${id}`
  );
  return response.data.data.admin;
}

export async function createAdmin(
  input: CreateAdminInput
): Promise<AdminAccount> {
  const response = await apiClient.post<ApiSuccessResponse<AdminItemData>>(
    "/admins",
    input
  );
  return response.data.data.admin;
}

export async function updateAdmin(
  id: string,
  input: UpdateAdminInput
): Promise<AdminAccount> {
  const response = await apiClient.patch<ApiSuccessResponse<AdminItemData>>(
    `/admins/${id}`,
    input
  );
  return response.data.data.admin;
}

export async function replaceAdminPermissions(
  id: string,
  input: ReplacePermissionsInput
): Promise<AdminAccount> {
  const response = await apiClient.put<ApiSuccessResponse<AdminItemData>>(
    `/admins/${id}/permissions`,
    input
  );
  return response.data.data.admin;
}

export async function updateAdminStatus(
  id: string,
  input: UpdateAdminStatusInput
): Promise<AdminStatusMutationData> {
  const response = await apiClient.patch<
    ApiSuccessResponse<AdminStatusMutationData>
  >(`/admins/${id}/status`, input);
  return response.data.data;
}

export async function resetAdminPassword(
  id: string,
  input: ResetAdminPasswordInput
): Promise<AdminResetPasswordData> {
  const response = await apiClient.post<
    ApiSuccessResponse<AdminResetPasswordData>
  >(`/admins/${id}/reset-password`, input);
  return response.data.data;
}

export async function revokeAdminSessions(
  id: string
): Promise<AdminRevokeSessionsData> {
  const response = await apiClient.post<
    ApiSuccessResponse<AdminRevokeSessionsData>
  >(`/admins/${id}/revoke-sessions`);
  return response.data.data;
}

export async function deleteAdmin(id: string): Promise<DeleteAdminData> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteAdminData>>(
    `/admins/${id}`
  );
  return response.data.data;
}
