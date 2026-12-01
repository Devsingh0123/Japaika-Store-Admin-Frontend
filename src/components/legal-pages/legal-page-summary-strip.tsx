"use client";

import { CheckCircle2, FilePenLine, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { LegalPageStatus, LegalPageSummaryStats } from "@/types/legal-page";

interface LegalPageSummaryStripProps {
  summary: LegalPageSummaryStats | undefined;
  isLoading: boolean;
  onQuickFilterStatus: (status: "" | LegalPageStatus) => void;
}

export function LegalPageSummaryStrip({
  summary,
  isLoading,
  onQuickFilterStatus,
}: LegalPageSummaryStripProps) {
  if (isLoading && !summary) {
    return (
      <div
        className="grid gap-3.5 sm:grid-cols-3"
        aria-label="Loading legal page summary"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="p-4">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2.5 h-4 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-3">
      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Total legal pages
          </span>
          <Scale className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.totalPages}
        </p>
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onQuickFilterStatus("")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="muted" className="text-[0.68rem]">
              Show all pages
            </Badge>
          </button>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Published live
          </span>
          <CheckCircle2
            className="size-4 text-success"
            aria-hidden="true"
          />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.publishedPages}
        </p>
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onQuickFilterStatus("published")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="success" className="text-[0.68rem]">
              Filter published
            </Badge>
          </button>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Draft pages
          </span>
          <FilePenLine className="size-4 text-warning" aria-hidden="true" />
        </div>
        <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
          {summary.draftPages}
        </p>
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onQuickFilterStatus("draft")}
            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="warning" className="text-[0.68rem]">
              Inspect drafts
            </Badge>
          </button>
        </div>
      </Card>
    </div>
  );
}
