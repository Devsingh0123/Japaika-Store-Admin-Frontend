"use client";

import { Crown, Shield, UserCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminSummary } from "@/types/admin";
import type { AdminAccountStatus, AdminRole } from "@/types/api";

interface AdminSummaryStripProps {
  summary: AdminSummary | undefined;
  isLoading: boolean;
  onQuickFilterRole: (role: AdminRole | "") => void;
  onQuickFilterStatus: (status: AdminAccountStatus | "") => void;
}

export function AdminSummaryStrip({
  summary,
  isLoading,
  onQuickFilterRole,
  onQuickFilterStatus,
}: AdminSummaryStripProps) {
  if (isLoading && !summary) {
    return (
      <div
        className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Loading admin account metrics"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-4">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2 h-4 w-36" />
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
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Total accounts
          </span>
          <Users className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.totalAdmins}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onQuickFilterRole("");
              onQuickFilterStatus("active");
            }}
            className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="success" className="tabular-nums text-[0.7rem]">
              {summary.byStatus.active ?? 0} active
            </Badge>
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickFilterRole("");
              onQuickFilterStatus("suspended");
            }}
            className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge
              variant={
                (summary.byStatus.suspended ?? 0) > 0 ? "destructive" : "muted"
              }
              className="tabular-nums text-[0.7rem]"
            >
              {summary.byStatus.suspended ?? 0} suspended
            </Badge>
          </button>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Super Admins
          </span>
          <Crown className="size-4 text-brand" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.byRole.super_admin ?? 0}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Full governance access
          </span>
          <button
            type="button"
            onClick={() => {
              onQuickFilterStatus("");
              onQuickFilterRole("super_admin");
            }}
            className="cursor-pointer text-xs font-medium text-brand hover:underline"
          >
            Filter
          </button>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Admins
          </span>
          <Shield className="size-4 text-info" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.byRole.admin ?? 0}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Explicit permission sets
          </span>
          <button
            type="button"
            onClick={() => {
              onQuickFilterStatus("");
              onQuickFilterRole("admin");
            }}
            className="cursor-pointer text-xs font-medium text-brand hover:underline"
          >
            Filter
          </button>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Employees
          </span>
          <UserCheck
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.byRole.employee ?? 0}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Task-scoped operators
          </span>
          <button
            type="button"
            onClick={() => {
              onQuickFilterStatus("");
              onQuickFilterRole("employee");
            }}
            className="cursor-pointer text-xs font-medium text-brand hover:underline"
          >
            Filter
          </button>
        </div>
      </Card>
    </div>
  );
}
