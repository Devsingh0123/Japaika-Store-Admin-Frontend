"use client";

import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";
import { ProductThumbnail } from "@/components/products/product-status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { SUPPORTED_MARKETS } from "@/lib/products/schemas";
import type { DashboardBestSellingProduct } from "@/types/dashboard";
import type { PricingCountry } from "@/types/product";

interface DashboardBestSellersCardProps {
  products: DashboardBestSellingProduct[];
  selectedCountry: PricingCountry | null;
  canViewProducts: boolean;
}

export function DashboardBestSellersCard({
  products,
  selectedCountry,
  canViewProducts,
}: DashboardBestSellersCardProps) {
  const scopeLabel = selectedCountry
    ? `Ranked by units sold · Selected period (${SUPPORTED_MARKETS[selectedCountry].label})`
    : "Ranked by units sold · Selected period";

  return (
    <Card className="flex min-w-0 flex-col">
      <CardHeader className="items-center justify-between gap-2 py-4">
        <div className="space-y-0.5">
          <CardTitle>Best-selling products</CardTitle>
          <CardDescription>{scopeLabel}</CardDescription>
        </div>

        {canViewProducts ? (
          <Link
            href="/products"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Catalog
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 p-0">
        {products.length === 0 ? (
          <div className="flex min-h-[210px] flex-col items-center justify-center gap-2 px-5 py-8 text-center text-muted-foreground">
            <Package className="size-6 opacity-45" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              No paid product sales in this period
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {products.map((item) => {
              const showInr =
                selectedCountry !== "US" && Number(item.revenue.INR) > 0;
              const showUsd =
                selectedCountry !== "IN" && Number(item.revenue.USD) > 0;

              return (
                <li
                  key={`${item.rank}-${item.productId ?? item.slug ?? item.name}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/35"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                      #{item.rank}
                    </span>
                    <ProductThumbnail
                      imageUrl={item.primaryImageUrl}
                      name={item.name}
                      size="sm"
                    />
                    <div className="min-w-0 space-y-0.5">
                      {item.productId && canViewProducts ? (
                        <Link
                          href={`/products/${item.productId}`}
                          className="block truncate text-sm font-medium text-foreground hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span className="block truncate text-sm font-medium text-foreground">
                          {item.name}
                        </span>
                      )}
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {item.unitsSold} unit{item.unitsSold === 1 ? "" : "s"}{" "}
                        sold
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                    {showInr ? (
                      <span>{formatCurrency(item.revenue.INR, "INR")}</span>
                    ) : null}
                    {showUsd ? (
                      <span>{formatCurrency(item.revenue.USD, "USD")}</span>
                    ) : null}
                    {!showInr && !showUsd ? (
                      <span className="text-muted-foreground">—</span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
