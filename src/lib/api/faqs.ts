import { apiClient } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  CreateFaqInput,
  DeleteFaqData,
  FaqDetail,
  FaqItemData,
  FaqListData,
  FaqListQuery,
  FaqStatus,
  FaqSummaryData,
  FaqSummaryStats,
  ReorderFaqsData,
  ReorderFaqsItem,
  UpdateFaqInput,
} from "@/types/faq";

export async function getFaqSummary(): Promise<FaqSummaryStats> {
  const response =
    await apiClient.get<ApiSuccessResponse<FaqSummaryData>>("/faqs/summary");
  return response.data.data.summary;
}

export async function listFaqs(
  query: FaqListQuery = {}
): Promise<FaqListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.status) params.status = query.status;
  if (query.uncategorized === true) {
    params.uncategorized = "true";
  } else if (query.category && query.category.trim() !== "") {
    params.category = query.category.trim();
  }
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<FaqListData>>(
    "/faqs",
    { params }
  );
  return response.data.data;
}

export async function getFaqById(id: string): Promise<FaqDetail> {
  const response = await apiClient.get<ApiSuccessResponse<FaqItemData>>(
    `/faqs/${encodeURIComponent(id)}`
  );
  return response.data.data.faq;
}

export async function createFaq(input: CreateFaqInput): Promise<FaqDetail> {
  const response = await apiClient.post<ApiSuccessResponse<FaqItemData>>(
    "/faqs",
    input
  );
  return response.data.data.faq;
}

export async function updateFaq(
  id: string,
  input: UpdateFaqInput
): Promise<FaqDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<FaqItemData>>(
    `/faqs/${encodeURIComponent(id)}`,
    input
  );
  return response.data.data.faq;
}

export async function updateFaqStatus(
  id: string,
  status: FaqStatus
): Promise<FaqDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<FaqItemData>>(
    `/faqs/${encodeURIComponent(id)}/status`,
    { status }
  );
  return response.data.data.faq;
}

export async function reorderFaqs(
  items: ReorderFaqsItem[]
): Promise<ReorderFaqsData> {
  const response = await apiClient.patch<ApiSuccessResponse<ReorderFaqsData>>(
    "/faqs/reorder",
    { items }
  );
  return response.data.data;
}

export async function deleteFaq(id: string): Promise<DeleteFaqData> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteFaqData>>(
    `/faqs/${encodeURIComponent(id)}`
  );
  return response.data.data;
}
