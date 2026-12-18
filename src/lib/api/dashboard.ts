import { apiClient } from "@/lib/api/client";
import type { ApiSuccessResponse } from "@/types/api";
import type { DashboardOverviewData, DashboardQuery } from "@/types/dashboard";

export async function getDashboardOverview(
  query: DashboardQuery = {}
): Promise<DashboardOverviewData> {
  const params: Record<string, string | number> = {};

  if (query.preset) params.preset = query.preset;
  if (query.dateFrom) params.dateFrom = query.dateFrom;
  if (query.dateTo) params.dateTo = query.dateTo;
  if (query.country) params.country = query.country;
  if (query.limit !== undefined) params.limit = query.limit;

  const response = await apiClient.get<
    ApiSuccessResponse<DashboardOverviewData>
  >("/dashboard", { params });

  return response.data.data;
}
