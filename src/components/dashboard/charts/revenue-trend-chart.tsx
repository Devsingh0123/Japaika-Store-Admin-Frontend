"use client";

import { useId, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/format";
import { SUPPORTED_MARKETS } from "@/lib/products/schemas";
import type {
  DashboardGranularity,
  DashboardTrendPoint,
} from "@/types/dashboard";
import type { PricingCountry, PricingCurrency } from "@/types/product";

interface RevenueTrendChartProps {
  trends: DashboardTrendPoint[];
  granularity: DashboardGranularity;
  selectedCountry: PricingCountry | null;
}

function formatBucketLabel(
  bucket: string,
  granularity: DashboardGranularity,
  compact = false
): string {
  const iso =
    granularity === "month" ? `${bucket}-01T00:00:00Z` : `${bucket}T00:00:00Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return bucket;
  }

  if (granularity === "month") {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: compact ? "2-digit" : "numeric",
      timeZone: "UTC",
    }).format(parsed);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed);
}

function formatCompactAxisCurrency(
  value: number,
  currency: PricingCurrency
): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

const REVENUE_CHART_CONFIG = {
  netRevenue: {
    label: "Net revenue",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function RevenueTrendChart({
  trends,
  granularity,
  selectedCountry,
}: RevenueTrendChartProps) {
  const gradientId = useId().replace(/:/g, "");
  const [selectedCurrency, setSelectedCurrency] =
    useState<PricingCurrency>("INR");

  const activeCurrency: PricingCurrency =
    selectedCountry === "US"
      ? "USD"
      : selectedCountry === "IN"
        ? "INR"
        : selectedCurrency;

  const chartData = useMemo(
    () =>
      trends.map((point) => ({
        date: point.date,
        label: formatBucketLabel(point.date, granularity, true),
        fullLabel: formatBucketLabel(point.date, granularity, false),
        netRevenue: Number(point[activeCurrency].netRevenue) || 0,
      })),
    [trends, granularity, activeCurrency]
  );

  const hasNegativeNet = useMemo(
    () => chartData.some((item) => item.netRevenue < 0),
    [chartData]
  );

  const scopeLabel = selectedCountry
    ? `Net ${activeCurrency} revenue · Selected period (${SUPPORTED_MARKETS[selectedCountry].label})`
    : `Net ${activeCurrency} revenue · Selected period (currencies kept separate)`;

  return (
    <Card className="flex min-w-0 flex-col overflow-hidden">
      <CardHeader className="items-center justify-between gap-3 py-4">
        <div className="space-y-0.5">
          <CardTitle>Revenue trends</CardTitle>
          <CardDescription>{scopeLabel}</CardDescription>
        </div>

        {!selectedCountry ? (
          <Tabs
            value={activeCurrency}
            onValueChange={(value) => {
              if (value) {
                setSelectedCurrency(value as PricingCurrency);
              }
            }}
          >
            <TabsList aria-label="Revenue trend currency">
              <TabsTrigger value="INR">INR (India)</TabsTrigger>
              <TabsTrigger value="USD">USD (USA)</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 pt-4">
        {chartData.length === 0 ? (
          <div className="flex h-[270px] flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <TrendingUp className="size-6 opacity-50" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              No revenue data in this period
            </p>
            <p className="text-xs">
              Adjust the date range or market filter to inspect revenue trends.
            </p>
          </div>
        ) : (
          <ChartContainer
            config={REVENUE_CHART_CONFIG}
            className="aspect-auto h-[270px] w-full"
          >
            <AreaChart
              accessibilityLayer
              data={chartData}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-netRevenue)"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-netRevenue)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={58}
                tickFormatter={(value: number) =>
                  formatCompactAxisCurrency(value, activeCurrency)
                }
              />
              {hasNegativeNet ? (
                <ReferenceLine y={0} stroke="var(--border-strong)" />
              ) : null}
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    indicator="line"
                    labelFormatter={(_value, payload) =>
                      payload?.[0]?.payload?.fullLabel ?? ""
                    }
                    formatter={(value) => (
                      <div className="flex flex-1 items-center justify-between gap-4">
                        <span className="text-muted-foreground">
                          Net revenue ({activeCurrency})
                        </span>
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {formatCurrency(Number(value), activeCurrency)}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="netRevenue"
                stroke="var(--color-netRevenue)"
                strokeWidth={2.25}
                fill={`url(#${gradientId})`}
                dot={chartData.length === 1}
                activeDot={{ r: 4 }}
                animationDuration={250}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
