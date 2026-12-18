"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw, Shield } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { OrderStatusChart } from "@/components/dashboard/charts/order-status-chart";
import { RevenueTrendChart } from "@/components/dashboard/charts/revenue-trend-chart";
import { DashboardBestSellersCard } from "@/components/dashboard/dashboard-best-sellers-card";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { DashboardKpiGrid } from "@/components/dashboard/dashboard-kpi-grid";
import { DashboardRecentOrdersCard } from "@/components/dashboard/dashboard-recent-orders-card";
import { ADMIN_NAV_GROUPS } from "@/components/layout/nav-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useDashboardOverviewQuery } from "@/hooks/use-dashboard";
import { ADMIN_ROLE_LABELS } from "@/lib/auth/rbac";
import { toUtcDateBoundaryIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  DashboardOverviewData,
  DashboardPreset,
  DashboardQuery,
} from "@/types/dashboard";
import type { PricingCountry } from "@/types/product";

const DASHBOARD_LIST_LIMIT = 5;

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading business overview">
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="mt-3 h-7 w-28" />
          <Skeleton className="mt-2 h-3.5 w-24" />
        </Card>
        <Card className="p-4">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="mt-3 h-7 w-28" />
          <Skeleton className="mt-2 h-3.5 w-24" />
        </Card>
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-8">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-[270px] w-full rounded-lg" />
        </Card>
        <Card className="p-5 xl:col-span-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-4 h-[270px] w-full rounded-lg" />
        </Card>
      </div>
    </div>
  );
}

function WorkspaceLaunchpad({ roleLabel }: { roleLabel: string }) {
  const { hasRole, hasAnyPermission } = useAuth();

  const permittedItems = ADMIN_NAV_GROUPS.flatMap((group) =>
    group.items
      .filter((item) => {
        if (item.href === "/") return false;
        if (item.allowedRoles && !hasRole(item.allowedRoles)) return false;
        if (item.anyPermissions && !hasAnyPermission(item.anyPermissions)) {
          return false;
        }
        return true;
      })
      .map((item) => ({ ...item, groupLabel: group.label }))
  );

  return (
    <Card>
      <CardHeader className="py-4">
        <div className="space-y-0.5">
          <CardTitle>Workspace modules</CardTitle>
          <CardDescription>
            Business overview metrics are hidden because your {roleLabel}{" "}
            account does not currently include order, product, or customer read
            permissions.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {permittedItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No portal modules are assigned to this account yet. Contact a Super
            Admin to grant module permissions.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {permittedItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-border-strong hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-brand">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.groupLabel}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function hasAnyOverviewAccess(data: DashboardOverviewData): boolean {
  return Boolean(data.access.orders || data.access.products || data.access.users);
}

export function DashboardView() {
  const { admin } = useAuth();

  const [preset, setPreset] = useState<DashboardPreset>("30d");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [country, setCountry] = useState<PricingCountry | "">("");

  const hasInvalidDateRange =
    Boolean(dateFromInput && dateToInput) && dateFromInput > dateToInput;

  const query: DashboardQuery = {
    preset,
    dateFrom: dateFromInput
      ? toUtcDateBoundaryIso(dateFromInput, "start")
      : undefined,
    dateTo: dateToInput
      ? toUtcDateBoundaryIso(dateToInput, "end")
      : undefined,
    country: country || undefined,
    limit: DASHBOARD_LIST_LIMIT,
  };

  const dashboardQuery = useDashboardOverviewQuery(
    query,
    Boolean(admin) && !hasInvalidDateRange
  );

  if (!admin) {
    return null;
  }

  const roleLabel = ADMIN_ROLE_LABELS[admin.role] ?? admin.role;
  const data = dashboardQuery.data;
  const resolvedCountry = data?.period.country ?? (country || null);

  const handleSelectPreset = (nextPreset: DashboardPreset) => {
    setPreset(nextPreset);
    setDateFromInput("");
    setDateToInput("");
  };

  const handleResetFilters = () => {
    setPreset("30d");
    setDateFromInput("");
    setDateToInput("");
    setCountry("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Business overview"
        description={`Storefront revenue, orders, and top products for ${admin.fullName}.`}
        badge={
          <Badge variant="brand">
            <Shield className="size-3 text-brand" aria-hidden="true" />
            {roleLabel}
          </Badge>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => dashboardQuery.refetch()}
            disabled={dashboardQuery.isFetching || hasInvalidDateRange}
            className="cursor-pointer"
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                dashboardQuery.isFetching && "animate-spin"
              )}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {!data || hasAnyOverviewAccess(data) ? (
        <DashboardFilterBar
          preset={preset}
          dateFromInput={dateFromInput}
          dateToInput={dateToInput}
          country={country}
          hasInvalidDateRange={hasInvalidDateRange}
          resolvedPeriod={data?.period}
          onSelectPreset={handleSelectPreset}
          onDateFromChange={setDateFromInput}
          onDateToChange={setDateToInput}
          onCountryChange={setCountry}
          onReset={handleResetFilters}
        />
      ) : null}

      {dashboardQuery.isLoading && !data ? (
        <DashboardSkeleton />
      ) : dashboardQuery.isError && !data ? (
        <ErrorState
          title="Unable to load business overview"
          message={dashboardQuery.error.message}
          onRetry={() => dashboardQuery.refetch()}
        />
      ) : data && !hasAnyOverviewAccess(data) ? (
        <WorkspaceLaunchpad roleLabel={roleLabel} />
      ) : data ? (
        <div
          className={cn(
            "space-y-5 transition-opacity",
            dashboardQuery.isPlaceholderData &&
              dashboardQuery.isFetching &&
              "opacity-80"
          )}
        >
          <DashboardKpiGrid data={data} selectedCountry={resolvedCountry} />

          {data.orders ? (
            <>
              <div className="grid gap-5 xl:grid-cols-12">
                <div className="min-w-0 xl:col-span-8">
                  <RevenueTrendChart
                    trends={data.orders.trends}
                    granularity={data.period.granularity}
                    selectedCountry={resolvedCountry}
                  />
                </div>
                <div className="min-w-0 xl:col-span-4">
                  <OrderStatusChart
                    statusBreakdown={data.orders.statusBreakdown}
                    totalOrders={data.orders.kpis.totalOrdersInPeriod}
                    selectedCountry={resolvedCountry}
                  />
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-7">
                  <DashboardRecentOrdersCard
                    orders={data.orders.queues.recentOrders}
                    selectedCountry={resolvedCountry}
                  />
                </div>
                <div className="min-w-0 lg:col-span-5">
                  <DashboardBestSellersCard
                    products={data.orders.bestSellingProducts}
                    selectedCountry={resolvedCountry}
                    canViewProducts={data.access.products}
                  />
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
