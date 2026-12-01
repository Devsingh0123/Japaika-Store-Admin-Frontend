import { apiClient } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  CreateLegalPageInput,
  DeleteLegalPageData,
  LegalPageDetail,
  LegalPageItemData,
  LegalPageListData,
  LegalPageListQuery,
  LegalPageStatus,
  LegalPageSummaryData,
  LegalPageSummaryStats,
  ReorderLegalPagesData,
  ReorderLegalPagesItem,
  UpdateLegalPageInput,
} from "@/types/legal-page";

export async function getLegalPageSummary(): Promise<LegalPageSummaryStats> {
  const response = await apiClient.get<ApiSuccessResponse<LegalPageSummaryData>>(
    "/legal-pages/summary"
  );
  return response.data.data.summary;
}

export async function listLegalPages(
  query: LegalPageListQuery = {}
): Promise<LegalPageListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.status) params.status = query.status;
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<LegalPageListData>>(
    "/legal-pages",
    { params }
  );
  return response.data.data;
}

export async function getLegalPageById(id: string): Promise<LegalPageDetail> {
  const response = await apiClient.get<ApiSuccessResponse<LegalPageItemData>>(
    `/legal-pages/${encodeURIComponent(id)}`
  );
  return response.data.data.legalPage;
}

export async function createLegalPage(
  input: CreateLegalPageInput
): Promise<LegalPageDetail> {
  const response = await apiClient.post<ApiSuccessResponse<LegalPageItemData>>(
    "/legal-pages",
    input
  );
  return response.data.data.legalPage;
}

export async function updateLegalPage(
  id: string,
  input: UpdateLegalPageInput
): Promise<LegalPageDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<LegalPageItemData>>(
    `/legal-pages/${encodeURIComponent(id)}`,
    input
  );
  return response.data.data.legalPage;
}

export async function updateLegalPageStatus(
  id: string,
  status: LegalPageStatus
): Promise<LegalPageDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<LegalPageItemData>>(
    `/legal-pages/${encodeURIComponent(id)}/status`,
    { status }
  );
  return response.data.data.legalPage;
}

export async function reorderLegalPages(
  items: ReorderLegalPagesItem[]
): Promise<ReorderLegalPagesData> {
  const response = await apiClient.patch<
    ApiSuccessResponse<ReorderLegalPagesData>
  >("/legal-pages/reorder", { items });
  return response.data.data;
}

export async function deleteLegalPage(
  id: string
): Promise<DeleteLegalPageData> {
  const response = await apiClient.delete<
    ApiSuccessResponse<DeleteLegalPageData>
  >(`/legal-pages/${encodeURIComponent(id)}`);
  return response.data.data;
}
