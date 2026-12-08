import { apiClient } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  AdminReview,
  CreateReviewInput,
  DeleteReviewData,
  ModerateReviewInput,
  ReviewItemData,
  ReviewListData,
  ReviewListQuery,
  ReviewSummaryData,
  ReviewSummaryStats,
  UpdateReviewInput,
} from "@/types/review";

export async function getReviewSummary(
  productId?: string
): Promise<ReviewSummaryStats> {
  const params = productId ? { productId } : undefined;
  const response = await apiClient.get<ApiSuccessResponse<ReviewSummaryData>>(
    "/reviews/summary",
    { params }
  );
  return response.data.data.summary;
}

export async function listReviews(
  query: ReviewListQuery = {}
): Promise<ReviewListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.productId) params.productId = query.productId;
  if (query.userId) params.userId = query.userId;
  if (query.orderId) params.orderId = query.orderId;
  if (query.status) params.status = query.status;
  if (query.source) params.source = query.source;
  if (query.rating !== undefined) params.rating = query.rating;
  if (query.verifiedOnly !== undefined) {
    params.verifiedOnly = String(query.verifiedOnly);
  }
  if (query.withImages !== undefined) {
    params.withImages = String(query.withImages);
  }
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<ReviewListData>>(
    "/reviews",
    { params }
  );
  return response.data.data;
}

export async function getReviewById(id: string): Promise<AdminReview> {
  const response = await apiClient.get<ApiSuccessResponse<ReviewItemData>>(
    `/reviews/${encodeURIComponent(id)}`
  );
  return response.data.data.review;
}

function buildReviewRequestBody(
  payload: CreateReviewInput["payload"] | UpdateReviewInput["payload"],
  imageFiles: File[] = []
): FormData | CreateReviewInput["payload"] | UpdateReviewInput["payload"] {
  if (imageFiles.length === 0) {
    return payload;
  }

  const formData = new FormData();
  formData.append("payload", JSON.stringify(payload));
  for (const file of imageFiles) {
    formData.append("images", file);
  }
  return formData;
}

export async function createReview(
  input: CreateReviewInput
): Promise<AdminReview> {
  const body = buildReviewRequestBody(input.payload, input.imageFiles ?? []);
  const response = await apiClient.post<ApiSuccessResponse<ReviewItemData>>(
    "/reviews",
    body
  );
  return response.data.data.review;
}

export async function updateReview(
  id: string,
  input: UpdateReviewInput
): Promise<AdminReview> {
  const body = buildReviewRequestBody(input.payload, input.imageFiles ?? []);
  const response = await apiClient.patch<ApiSuccessResponse<ReviewItemData>>(
    `/reviews/${encodeURIComponent(id)}`,
    body
  );
  return response.data.data.review;
}

export async function moderateReview(
  id: string,
  input: ModerateReviewInput
): Promise<AdminReview> {
  const response = await apiClient.patch<ApiSuccessResponse<ReviewItemData>>(
    `/reviews/${encodeURIComponent(id)}/status`,
    input
  );
  return response.data.data.review;
}

export async function deleteReview(id: string): Promise<DeleteReviewData> {
  const response = await apiClient.delete<ApiSuccessResponse<DeleteReviewData>>(
    `/reviews/${encodeURIComponent(id)}`
  );
  return response.data.data;
}
