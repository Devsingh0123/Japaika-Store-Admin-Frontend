"use client";

import {
  Camera,
  CheckCircle2,
  Clock,
  MessageSquareText,
  Star,
  XCircle,
} from "lucide-react";
import { StarRatingDisplay } from "@/components/reviews/review-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ReviewSource, ReviewStatus, ReviewSummaryStats } from "@/types/review";

interface ReviewSummaryStripProps {
  summary: ReviewSummaryStats | undefined;
  isLoading: boolean;
  isScopedByProduct: boolean;
  activeRating?: number;
  activeStatus?: ReviewStatus | "";
  activeSource?: ReviewSource | "";
  activeWithImages?: boolean;
  onQuickFilterAll: () => void;
  onQuickFilterStatus: (status: ReviewStatus) => void;
  onQuickFilterRating: (rating: number) => void;
  onQuickFilterSource: (source: ReviewSource) => void;
  onQuickFilterWithImages: () => void;
}

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

export function ReviewSummaryStrip({
  summary,
  isLoading,
  isScopedByProduct,
  activeRating,
  activeStatus,
  activeSource,
  activeWithImages,
  onQuickFilterAll,
  onQuickFilterStatus,
  onQuickFilterRating,
  onQuickFilterSource,
  onQuickFilterWithImages,
}: ReviewSummaryStripProps) {
  if (isLoading && !summary) {
    return (
      <div
        className="grid gap-3.5 lg:grid-cols-[minmax(280px,1.15fr)_repeat(2,minmax(0,1fr))]"
        aria-label="Loading review summary"
      >
        <Card className="p-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-3 h-9 w-24" />
          <div className="mt-3 space-y-2">
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-full" />
          </div>
        </Card>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card key={idx} className="p-4">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-7 w-16" />
              <Skeleton className="mt-2.5 h-5 w-28" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  const { counts, ratingSummary } = summary;
  const approvedTotal = ratingSummary.totalReviews;

  return (
    <div className="grid gap-3.5 lg:grid-cols-[minmax(290px,1.15fr)_minmax(0,2fr)]">
      {/* Approved Storefront Rating Snapshot + Interactive Distribution Bars */}
      <Card className="flex flex-col justify-between p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Approved rating
              </span>
              {isScopedByProduct ? (
                <Badge variant="brand" className="px-1.5 py-0 text-[0.65rem]">
                  Selected product
                </Badge>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="tabular-nums text-3xl font-semibold tracking-tight text-foreground">
                {ratingSummary.averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">/ 5.0</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <StarRatingDisplay rating={ratingSummary.averageRating} size="sm" />
              <span className="text-xs tabular-nums text-muted-foreground">
                {approvedTotal} approved
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3.5 space-y-1.5">
          {STAR_LEVELS.map((stars) => {
            const count = ratingSummary.distribution[stars] ?? 0;
            const pct =
              approvedTotal > 0 ? Math.round((count / approvedTotal) * 100) : 0;
            const isSelected = activeRating === stars;

            return (
              <button
                key={stars}
                type="button"
                onClick={() => onQuickFilterRating(stars)}
                className={cn(
                  "group flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-0.5 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected && "bg-brand-muted/60"
                )}
                aria-label={`Filter by ${stars} star reviews (${count})`}
              >
                <span className="inline-flex w-8 shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-foreground">
                  {stars}
                  <Star
                    className="size-3 fill-brand text-brand"
                    aria-hidden="true"
                  />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[0.7rem] tabular-nums text-muted-foreground">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Moderation & Trust KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total reviews
            </span>
            <MessageSquareText
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {counts.totalReviews}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onQuickFilterAll}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge variant="muted" className="text-[0.68rem]">
                Show all
              </Badge>
            </button>
            <button
              type="button"
              onClick={onQuickFilterWithImages}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeWithImages ? "brand" : "outline"}
                className="gap-1 text-[0.68rem] tabular-nums"
              >
                <Camera className="size-2.5" aria-hidden="true" />
                {counts.withImagesReviews} with photos
              </Badge>
            </button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Pending moderation
            </span>
            <Clock className="size-4 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {counts.pendingReviews}
          </p>
          <div className="mt-2">
            <button
              type="button"
              onClick={() => onQuickFilterStatus("pending")}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeStatus === "pending" ? "warning" : "outline"}
                className="text-[0.68rem]"
              >
                Review pending queue
              </Badge>
            </button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Approved &amp; rejected
            </span>
            <CheckCircle2
              className="size-4 text-success"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 flex items-baseline gap-3 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-foreground">
              {counts.approvedReviews}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <XCircle className="size-3 text-destructive" aria-hidden="true" />
              {counts.rejectedReviews} rejected
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onQuickFilterStatus("approved")}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeStatus === "approved" ? "success" : "outline"}
                className="text-[0.68rem]"
              >
                Filter approved
              </Badge>
            </button>
            <button
              type="button"
              onClick={() => onQuickFilterStatus("rejected")}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeStatus === "rejected" ? "destructive" : "outline"}
                className="text-[0.68rem]"
              >
                Rejected
              </Badge>
            </button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Source &amp; verified mix
            </span>
            <span className="text-[0.7rem] font-medium tabular-nums text-success">
              {counts.verifiedPurchaseReviews} verified
            </span>
          </div>
          <p className="mt-2 tabular-nums text-sm font-medium text-foreground">
            {counts.customerReviews} customer · {counts.adminReviews} admin
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onQuickFilterSource("customer")}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeSource === "customer" ? "brand" : "outline"}
                className="text-[0.68rem]"
              >
                Customer ({counts.customerReviews})
              </Badge>
            </button>
            <button
              type="button"
              onClick={() => onQuickFilterSource("admin")}
              className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge
                variant={activeSource === "admin" ? "brand" : "outline"}
                className="text-[0.68rem]"
              >
                Admin ({counts.adminReviews})
              </Badge>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
