"use client";

import {
  BadgeCheck,
  ShieldAlert,
  ShoppingBag,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CustomerAccountStatus, CustomerSummaryStats } from "@/types/user";

interface UserSummaryStripProps {
  summary: CustomerSummaryStats | undefined;
  isLoading: boolean;
  onQuickFilterStatus: (status: CustomerAccountStatus | "") => void;
  onQuickFilterVerified: (verified: boolean | undefined) => void;
  onQuickFilterHasOrders: (hasOrders: boolean | undefined) => void;
}

export function UserSummaryStrip({
  summary,
  isLoading,
  onQuickFilterStatus,
  onQuickFilterVerified,
  onQuickFilterHasOrders,
}: UserSummaryStripProps) {
  if (isLoading && !summary) {
    return (
      <div
        className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Loading customer metrics"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-4">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="mt-3 h-7 w-20" />
            <Skeleton className="mt-2.5 h-4 w-36" />
          </Card>
        ))}
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {/* Total Customers */}
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Total users
          </span>
          <Users
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.totalUsers.toLocaleString("en-IN")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickFilterStatus("active")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="success" className="text-[0.68rem] tabular-nums">
              {summary.activeUsers} active
            </Badge>
          </button>
          <button
            type="button"
            onClick={() => onQuickFilterStatus("")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="muted" className="text-[0.68rem]">
              Show all
            </Badge>
          </button>
        </div>
      </Card>

      {/* Email Verification */}
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Verified emails
          </span>
          <BadgeCheck className="size-4 text-success" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.verifiedUsers.toLocaleString("en-IN")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickFilterVerified(true)}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="info" className="text-[0.68rem] tabular-nums">
              {summary.verifiedUsers} verified
            </Badge>
          </button>
          <button
            type="button"
            onClick={() => onQuickFilterVerified(false)}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="muted" className="text-[0.68rem] tabular-nums">
              {summary.unverifiedUsers} unverified
            </Badge>
          </button>
        </div>
      </Card>

      {/* Ordering Customers */}
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Ordering customers
          </span>
          <ShoppingBag className="size-4 text-brand" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.usersWithOrders.toLocaleString("en-IN")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickFilterHasOrders(true)}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="brand" className="text-[0.68rem]">
              With orders
            </Badge>
          </button>
          <button
            type="button"
            onClick={() => onQuickFilterHasOrders(false)}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="muted" className="text-[0.68rem] tabular-nums">
              {Math.max(0, summary.totalUsers - summary.usersWithOrders)} no
              orders
            </Badge>
          </button>
        </div>
      </Card>

      {/* Blocked Accounts */}
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Blocked accounts
          </span>
          <ShieldAlert
            className={
              summary.blockedUsers > 0
                ? "size-4 text-destructive"
                : "size-4 text-muted-foreground"
            }
            aria-hidden="true"
          />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.blockedUsers.toLocaleString("en-IN")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onQuickFilterStatus("suspended")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge
              variant={summary.blockedUsers > 0 ? "destructive" : "muted"}
              className="text-[0.68rem]"
            >
              {summary.blockedUsers > 0
                ? "Inspect blocked"
                : "No blocked users"}
            </Badge>
          </button>
        </div>
      </Card>
    </div>
  );
}
