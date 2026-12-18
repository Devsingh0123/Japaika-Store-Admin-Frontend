"use client";

import Link from "next/link";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { OrderStatusBadge } from "@/components/orders/order-badges";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { SUPPORTED_MARKETS } from "@/lib/products/schemas";
import type { DashboardRecentOrder } from "@/types/dashboard";
import type { PricingCountry } from "@/types/product";

interface DashboardRecentOrdersCardProps {
  orders: DashboardRecentOrder[];
  selectedCountry: PricingCountry | null;
}

export function DashboardRecentOrdersCard({
  orders,
  selectedCountry,
}: DashboardRecentOrdersCardProps) {
  const recentFive = orders.slice(0, 5);
  const scopeLabel = selectedCountry
    ? `Latest 5 orders · ${SUPPORTED_MARKETS[selectedCountry].label} (all dates)`
    : "Latest 5 orders across all dates";

  return (
    <Card className="flex min-w-0 flex-col">
      <CardHeader className="items-center justify-between gap-3 py-4">
        <div className="space-y-0.5">
          <CardTitle>Recent orders</CardTitle>
          <CardDescription>{scopeLabel}</CardDescription>
        </div>

        <Link
          href="/orders"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View all
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1 p-0">
        {recentFive.length === 0 ? (
          <div className="flex min-h-[210px] flex-col items-center justify-center gap-2 px-5 py-8 text-center text-muted-foreground">
            <ShoppingBag className="size-6 opacity-45" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              No recent orders yet
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recentFive.map((order) => {
              const customerName =
                order.customer?.fullName ||
                order.customer?.email ||
                "Guest customer";

              return (
                <li
                  key={order.id}
                  className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-foreground underline-offset-2 hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {order.orderNumber}
                      </Link>
                      <Badge
                        variant="outline"
                        className="px-1.5 py-0 font-mono text-[0.65rem]"
                      >
                        {order.country}
                      </Badge>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {customerName} ·{" "}
                      {order.createdAt ? formatDateTime(order.createdAt) : "—"}
                    </p>
                  </div>

                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(order.grandTotalAmount, order.currency)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
