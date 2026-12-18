"use client";

import type { ReactNode } from "react";
import {
  DollarSign,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { SUPPORTED_MARKETS } from "@/lib/products/schemas";
import { cn } from "@/lib/utils";
import type { DashboardOverviewData } from "@/types/dashboard";
import type { PricingCountry } from "@/types/product";

interface DashboardKpiGridProps {
  data: DashboardOverviewData;
  selectedCountry: PricingCountry | null;
}

function KpiCard({
  label,
  value,
  scope,
  icon,
  tone = "neutral",
  valueClassName,
}: {
  label: string;
  value: string;
  scope: string;
  icon: ReactNode;
  tone?: "brand" | "neutral";
  valueClassName?: string;
}) {
  return (
    <Card className="flex flex-col justify-between p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg",
            tone === "brand"
              ? "bg-brand-muted text-brand"
              : "bg-muted text-foreground/80"
          )}
        >
          {icon}
        </span>
      </div>

      <p
        className={cn(
          "mt-2.5 tabular-nums text-2xl font-semibold tracking-tight text-foreground",
          valueClassName
        )}
      >
        {value}
      </p>

      <p className="mt-1.5 text-[0.72rem] text-muted-foreground">{scope}</p>
    </Card>
  );
}

export function DashboardKpiGrid({
  data,
  selectedCountry,
}: DashboardKpiGridProps) {
  const showInr = Boolean(data.orders) && selectedCountry !== "US";
  const showUsd = Boolean(data.orders) && selectedCountry !== "IN";
  const showOrders = Boolean(data.orders);
  const showCustomers = Boolean(data.customers);
  const showProducts = Boolean(data.inventory);

  const marketLabel = selectedCountry
    ? SUPPORTED_MARKETS[selectedCountry].label
    : "All markets";

  const revenueCards: ReactNode[] = [];
  if (showInr && data.orders) {
    const netInr = data.orders.revenue.INR.netRevenue;
    revenueCards.push(
      <KpiCard
        key="inr"
        label="India Net Revenue (INR)"
        value={formatCurrency(netInr, "INR")}
        scope="Selected period · India"
        tone="brand"
        valueClassName={Number(netInr) < 0 ? "text-destructive" : undefined}
        icon={<IndianRupee className="size-3.5" aria-hidden="true" />}
      />
    );
  }
  if (showUsd && data.orders) {
    const netUsd = data.orders.revenue.USD.netRevenue;
    revenueCards.push(
      <KpiCard
        key="usd"
        label="USA Net Revenue (USD)"
        value={formatCurrency(netUsd, "USD")}
        scope="Selected period · USA"
        tone="brand"
        valueClassName={Number(netUsd) < 0 ? "text-destructive" : undefined}
        icon={<DollarSign className="size-3.5" aria-hidden="true" />}
      />
    );
  }

  const totalCards: ReactNode[] = [];
  if (showOrders && data.orders) {
    totalCards.push(
      <KpiCard
        key="orders"
        label="Total orders"
        value={data.orders.kpis.totalOrdersInPeriod.toLocaleString("en-IN")}
        scope={`Selected period · ${marketLabel}`}
        icon={<ShoppingBag className="size-3.5" aria-hidden="true" />}
      />
    );
  }
  if (showCustomers && data.customers) {
    totalCards.push(
      <KpiCard
        key="customers"
        label="Total customers"
        value={data.customers.totalUsers.toLocaleString("en-IN")}
        scope="All-time · All markets"
        icon={<Users className="size-3.5" aria-hidden="true" />}
      />
    );
  }
  if (showProducts && data.inventory) {
    const totalProducts =
      data.inventory.summary.activeProducts +
      data.inventory.summary.draftProducts +
      data.inventory.summary.archivedProducts;
    totalCards.push(
      <KpiCard
        key="products"
        label="Total products"
        value={totalProducts.toLocaleString("en-IN")}
        scope="Current catalog · All markets"
        icon={<Package className="size-3.5" aria-hidden="true" />}
      />
    );
  }

  const totalVisible = revenueCards.length + totalCards.length;
  if (totalVisible === 0) {
    return null;
  }

  // Split 5-card All-markets layout into a crisp 2-col Revenue row + 3-col Totals row
  if (revenueCards.length === 2 && totalCards.length > 0) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">{revenueCards}</div>
        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2",
            totalCards.length >= 3
              ? "lg:grid-cols-3"
              : totalCards.length === 2
                ? "lg:grid-cols-2"
                : "lg:grid-cols-1"
          )}
        >
          {totalCards}
        </div>
      </div>
    );
  }

  const singleRowCards = [...revenueCards, ...totalCards];
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        singleRowCards.length >= 4
          ? "xl:grid-cols-4"
          : singleRowCards.length === 3
            ? "xl:grid-cols-3"
            : singleRowCards.length === 2
              ? "xl:grid-cols-2"
              : "xl:grid-cols-1"
      )}
    >
      {singleRowCards}
    </div>
  );
}
