"use client";

import { BadgeCheck, ShieldCheck, Star, User } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { REVIEW_SOURCE_LABELS, REVIEW_STATUS_META } from "@/lib/reviews/schemas";
import { cn } from "@/lib/utils";
import type { ReviewSource, ReviewStatus } from "@/types/review";

export function StarRatingDisplay({
  rating,
  size = "sm",
  showValue = false,
  className,
}: {
  rating: number;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
  className?: string;
}) {
  const starSize =
    size === "xs" ? "size-3" : size === "md" ? "size-4" : "size-3.5";

  return (
    <div
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`${rating} out of 5 stars`}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((value) => (
          <Star
            key={value}
            className={cn(
              starSize,
              value <= Math.round(rating)
                ? "fill-brand text-brand"
                : "text-border-strong"
            )}
          />
        ))}
      </div>
      {showValue ? (
        <span className="text-xs font-semibold tabular-nums text-foreground">
          {rating.toFixed(1)}
        </span>
      ) : null}
    </div>
  );
}

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const meta = REVIEW_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function ReviewSourceBadge({ source }: { source: ReviewSource }) {
  const isAdmin = source === "admin";
  return (
    <Badge
      variant={isAdmin ? "brand" : "secondary"}
      className="gap-1 text-[0.68rem]"
    >
      {isAdmin ? (
        <ShieldCheck className="size-3" aria-hidden="true" />
      ) : (
        <User className="size-3 text-muted-foreground" aria-hidden="true" />
      )}
      {REVIEW_SOURCE_LABELS[source]}
    </Badge>
  );
}

export function VerifiedPurchaseBadge({
  className,
}: {
  className?: string;
}) {
  return (
    <Badge variant="success" className={cn("gap-1 text-[0.68rem]", className)}>
      <BadgeCheck className="size-3" aria-hidden="true" />
      Verified purchase
    </Badge>
  );
}
