"use client";

import { useMemo } from "react";
import { Cell, Label, Pie, PieChart } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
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
import { ORDER_STATUS_LABELS } from "@/lib/orders/schemas";
import { SUPPORTED_MARKETS } from "@/lib/products/schemas";
import type { OrderStatus } from "@/types/order";
import type { PricingCountry } from "@/types/product";

interface OrderStatusChartProps {
  statusBreakdown: Record<OrderStatus, number>;
  totalOrders: number;
  selectedCountry: PricingCountry | null;
}

const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  delivered: "var(--success)",
  shipped: "var(--chart-4)",
  packed: "var(--info)",
  processing: "var(--chart-2)",
  confirmed: "var(--chart-1)",
  pending_payment: "var(--warning)",
  cancelled: "var(--destructive)",
};

const ORDER_STATUS_CONFIG = Object.fromEntries(
  (Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((key) => [
    key,
    { label: ORDER_STATUS_LABELS[key], color: ORDER_STATUS_COLORS[key] },
  ])
) satisfies ChartConfig;

export function OrderStatusChart({
  statusBreakdown,
  totalOrders,
  selectedCountry,
}: OrderStatusChartProps) {
  const { items, total } = useMemo(() => {
    const entries = (Object.keys(ORDER_STATUS_LABELS) as OrderStatus[])
      .map((key) => ({
        key,
        label: ORDER_STATUS_LABELS[key],
        value: statusBreakdown[key] ?? 0,
        fill: ORDER_STATUS_COLORS[key],
      }))
      .filter((entry) => entry.value > 0);

    const sum = entries.reduce((acc, item) => acc + item.value, 0);
    return { items: entries, total: sum || totalOrders };
  }, [statusBreakdown, totalOrders]);

  const scopeLabel = selectedCountry
    ? `Selected period · ${SUPPORTED_MARKETS[selectedCountry].label}`
    : "Selected period · All markets";

  return (
    <Card className="flex min-w-0 flex-col overflow-hidden">
      <CardHeader className="py-4">
        <div className="space-y-0.5">
          <CardTitle>Order status</CardTitle>
          <CardDescription>{scopeLabel}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
        {items.length === 0 ? (
          <div className="flex h-[250px] flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <PieChartIcon className="size-6 opacity-50" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              No orders in this period
            </p>
            <p className="text-xs">Status distribution appears once orders arrive.</p>
          </div>
        ) : (
          <>
            <ChartContainer
              config={ORDER_STATUS_CONFIG}
              className="mx-auto aspect-square h-[185px] w-full max-w-[220px]"
            >
              <PieChart accessibilityLayer>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel nameKey="key" />}
                />
                <Pie
                  data={items}
                  dataKey="value"
                  nameKey="key"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={items.length > 1 ? 2 : 0}
                  strokeWidth={2}
                  stroke="var(--card)"
                  animationDuration={250}
                >
                  {items.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-xl font-semibold tabular-nums"
                            >
                              {total.toLocaleString("en-IN")}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 18}
                              className="fill-muted-foreground text-[11px]"
                            >
                              Orders
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            <ul className="space-y-1.5 border-t border-border/70 pt-3">
              {items.map((item) => {
                const pct =
                  total > 0 ? Math.round((item.value / total) * 100) : 0;
                return (
                  <li
                    key={item.key}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.fill }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-foreground">
                      {item.value}{" "}
                      <span className="text-muted-foreground">({pct}%)</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
