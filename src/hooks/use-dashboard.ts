"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDashboardOverview } from "@/lib/api/dashboard";
import type { DashboardQuery } from "@/types/dashboard";

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;

export function useDashboardOverviewQuery(
  query: DashboardQuery,
  enabled = true
) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, query],
    queryFn: () => getDashboardOverview(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}
