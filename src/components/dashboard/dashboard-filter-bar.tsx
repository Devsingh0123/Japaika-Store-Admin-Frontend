"use client";

import { Calendar, Globe, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/format";
import { SUPPORTED_COUNTRIES, SUPPORTED_MARKETS } from "@/lib/products/schemas";
import type { DashboardPeriodMeta, DashboardPreset } from "@/types/dashboard";
import type { PricingCountry } from "@/types/product";

export const DASHBOARD_PRESETS: readonly {
  value: DashboardPreset;
  label: string;
}[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "this_month", label: "This month" },
  { value: "all", label: "All time" },
];

interface DashboardFilterBarProps {
  preset: DashboardPreset;
  dateFromInput: string;
  dateToInput: string;
  country: PricingCountry | "";
  hasInvalidDateRange: boolean;
  resolvedPeriod?: DashboardPeriodMeta;
  onSelectPreset: (preset: DashboardPreset) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onCountryChange: (value: PricingCountry | "") => void;
  onReset: () => void;
}

export function DashboardFilterBar({
  preset,
  dateFromInput,
  dateToInput,
  country,
  hasInvalidDateRange,
  resolvedPeriod,
  onSelectPreset,
  onDateFromChange,
  onDateToChange,
  onCountryChange,
  onReset,
}: DashboardFilterBarProps) {
  const isCustomRange = Boolean(dateFromInput || dateToInput);
  const isDirty = preset !== "30d" || isCustomRange || country !== "";

  const windowCaption = resolvedPeriod?.dateFrom
    ? `${formatDate(resolvedPeriod.dateFrom)} – ${
        resolvedPeriod.dateTo ? formatDate(resolvedPeriod.dateTo) : "Now"
      } (${resolvedPeriod.granularity === "month" ? "Monthly" : "Daily"} · UTC)`
    : resolvedPeriod
      ? `All time (${
          resolvedPeriod.granularity === "month" ? "Monthly" : "Daily"
        } · UTC)`
      : null;

  const marketCaption = resolvedPeriod?.country
    ? `${SUPPORTED_MARKETS[resolvedPeriod.country].label} (${
        SUPPORTED_MARKETS[resolvedPeriod.country].currency
      })`
    : "All markets";

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-[var(--shadow-xs)]">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Preset & Custom Date Range */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs
            value={isCustomRange ? "" : preset}
            onValueChange={(value) => {
              if (value) {
                onSelectPreset(value as DashboardPreset);
              }
            }}
          >
            <TabsList
              aria-label="Dashboard date range presets"
              className="max-w-full overflow-x-auto"
            >
              {DASHBOARD_PRESETS.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-1.5">
            <Calendar
              className="hidden size-3.5 text-muted-foreground sm:inline"
              aria-hidden="true"
            />
            <Input
              type="date"
              aria-label="Filter from date (UTC)"
              value={dateFromInput}
              onChange={(event) => onDateFromChange(event.target.value)}
              className="h-9 w-[136px] text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="Filter to date (UTC)"
              value={dateToInput}
              onChange={(event) => onDateToChange(event.target.value)}
              className="h-9 w-[136px] text-xs"
            />
          </div>
        </div>

        {/* Country Filter + Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Globe
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <Select
              aria-label="Filter by market country"
              value={country}
              onChange={(event) =>
                onCountryChange(event.target.value as PricingCountry | "")
              }
              className="h-9 min-w-[165px] text-xs"
            >
              <option value="">All markets (INR &amp; USD)</option>
              {SUPPORTED_COUNTRIES.map((code) => (
                <option key={code} value={code}>
                  {SUPPORTED_MARKETS[code].label} ({SUPPORTED_MARKETS[code].currency})
                </option>
              ))}
            </Select>
          </div>

          {isDirty ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9 cursor-pointer text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Button>
          ) : null}
        </div>
      </div>

      {/* Period Scope / Date Validation */}
      {hasInvalidDateRange ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          Start date must be on or before end date.
        </p>
      ) : windowCaption ? (
        <p className="text-[0.72rem] tabular-nums text-muted-foreground">
          Period:{" "}
          <span className="font-medium text-foreground">{windowCaption}</span> ·{" "}
          Market:{" "}
          <span className="font-medium text-foreground">{marketCaption}</span>
        </p>
      ) : null}
    </div>
  );
}
