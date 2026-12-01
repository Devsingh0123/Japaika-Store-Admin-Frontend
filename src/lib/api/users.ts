import { apiClient } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  BlockCustomerInput,
  BlockCustomerResultData,
  CustomerDetail,
  CustomerItemData,
  CustomerListData,
  CustomerListQuery,
  CustomerSummaryData,
  CustomerSummaryQuery,
  CustomerSummaryStats,
  UnblockCustomerInput,
  UnblockCustomerResultData,
  UpdateCustomerProfileInput,
} from "@/types/user";

export async function getUserSummary(
  query: CustomerSummaryQuery = {}
): Promise<CustomerSummaryStats> {
  const params: Record<string, string> = {};
  if (query.dateFrom) params.dateFrom = query.dateFrom;
  if (query.dateTo) params.dateTo = query.dateTo;

  const response = await apiClient.get<ApiSuccessResponse<CustomerSummaryData>>(
    "/users/summary",
    { params }
  );
  return response.data.data.summary;
}

export async function listUsers(
  query: CustomerListQuery = {}
): Promise<CustomerListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.status) params.status = query.status;
  if (query.isEmailVerified !== undefined) {
    params.isEmailVerified = String(query.isEmailVerified);
  }
  if (query.hasOrders !== undefined) {
    params.hasOrders = String(query.hasOrders);
  }
  if (query.dateFrom) params.dateFrom = query.dateFrom;
  if (query.dateTo) params.dateTo = query.dateTo;
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<CustomerListData>>(
    "/users",
    { params }
  );
  return response.data.data;
}

export async function getUserById(id: string): Promise<CustomerDetail> {
  const response = await apiClient.get<ApiSuccessResponse<CustomerItemData>>(
    `/users/${encodeURIComponent(id)}`
  );
  return response.data.data.user;
}

export async function updateUserProfile(
  id: string,
  input: UpdateCustomerProfileInput
): Promise<CustomerDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<CustomerItemData>>(
    `/users/${encodeURIComponent(id)}`,
    input
  );
  return response.data.data.user;
}

export async function blockUser(
  id: string,
  input: BlockCustomerInput
): Promise<BlockCustomerResultData> {
  const response = await apiClient.post<
    ApiSuccessResponse<BlockCustomerResultData>
  >(`/users/${encodeURIComponent(id)}/block`, input);
  return response.data.data;
}

export async function unblockUser(
  id: string,
  input: UnblockCustomerInput = {}
): Promise<UnblockCustomerResultData> {
  const response = await apiClient.post<
    ApiSuccessResponse<UnblockCustomerResultData>
  >(`/users/${encodeURIComponent(id)}/unblock`, input);
  return response.data.data;
}
