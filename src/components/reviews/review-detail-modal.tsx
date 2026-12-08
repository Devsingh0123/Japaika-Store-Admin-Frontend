"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Package,
  ShoppingBag,
  Trash2,
  User,
  X,
  XCircle,
} from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import {
  ReviewSourceBadge,
  ReviewStatusBadge,
  StarRatingDisplay,
  VerifiedPurchaseBadge,
} from "@/components/reviews/review-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useModerateReviewMutation,
  useReviewDetailQuery,
} from "@/hooks/use-reviews";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import { MAX_MODERATION_NOTE_LENGTH } from "@/lib/reviews/schemas";
import { cn } from "@/lib/utils";
import type { AdminReview, ReviewStatus } from "@/types/review";

interface ReviewDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewId: string | null;
  canModerate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (review: AdminReview) => void;
  onDelete: (review: AdminReview) => void;
}

function formatAdminName(
  admin: AdminReview["moderatedByAdmin"] | null | undefined
): string {
  if (!admin) return "—";
  return admin.fullName || admin.email || "Admin";
}

function ReviewDetailBody({
  review,
  canModerate,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onClose,
}: {
  review: AdminReview;
  canModerate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (review: AdminReview) => void;
  onDelete: (review: AdminReview) => void;
  onClose: () => void;
}) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [noteDraft, setNoteDraft] = useState(review.moderationNote ?? "");
  const moderateMutation = useModerateReviewMutation();

  const activeImage =
    review.images[selectedImageIdx] ?? review.images[0] ?? null;
  const canEditAdminReview = canUpdate && review.source === "admin";

  const handleQuickModerate = async (status: ReviewStatus) => {
    await moderateMutation.mutateAsync({
      id: review.id,
      input: {
        status,
        moderationNote: noteDraft.trim() || null,
      },
    });
  };

  return (
    <>
      <DialogHeader className="shrink-0">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="truncate">
              {review.title || `Review by ${review.reviewerName}`}
            </DialogTitle>
            <ReviewStatusBadge status={review.status} />
            <ReviewSourceBadge source={review.source} />
            {review.isVerifiedPurchase ? <VerifiedPurchaseBadge /> : null}
          </div>
          <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{review.reviewerName}</span>
            {review.reviewerLocation ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden="true" />
                {review.reviewerLocation}
              </span>
            ) : null}
            <span className="tabular-nums">
              Submitted {formatDateTime(review.createdAt, "—")}
            </span>
          </DialogDescription>
        </div>

        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close review details"
              className="cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        {/* Rating & Full Review Content */}
        <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StarRatingDisplay rating={review.rating} size="md" showValue />
            {review.source === "customer" ? (
              <Badge variant="outline" className="text-[0.68rem]">
                Customer copy is read-only
              </Badge>
            ) : null}
          </div>

          {review.title ? (
            <h3 className="text-sm font-semibold text-foreground">
              {review.title}
            </h3>
          ) : null}

          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {review.comment}
          </p>
        </div>

        {/* Attached Photos + Lightbox Preview */}
        {review.images.length > 0 && activeImage ? (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Review photos ({review.images.length})
            </p>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
              <div className="relative h-52 overflow-hidden rounded-xl border border-border bg-muted/30 sm:h-60">
                <Image
                  src={activeImage.url}
                  alt={
                    activeImage.altText ||
                    `Review photo ${selectedImageIdx + 1}`
                  }
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>

              {review.images.length > 1 ? (
                <div className="flex gap-2 overflow-x-auto sm:flex-col sm:overflow-y-auto">
                  {review.images.map((img, idx) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={cn(
                        "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all sm:h-18 sm:w-full",
                        idx === selectedImageIdx
                          ? "border-brand ring-2 ring-brand/30"
                          : "border-border opacity-75 hover:opacity-100"
                      )}
                      aria-label={`View review photo ${idx + 1}`}
                    >
                      <Image
                        src={img.url}
                        alt={img.altText || `Thumbnail ${idx + 1}`}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            {activeImage.altText ? (
              <p className="text-xs text-muted-foreground">
                Caption: {activeImage.altText}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Linked Product, Customer & Order Context */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 rounded-lg border border-border bg-card p-3 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-muted-foreground">
              <Package className="size-3.5" aria-hidden="true" />
              Product
            </p>
            {review.product ? (
              <Link
                href={`/products/${review.product.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-medium text-foreground hover:text-brand"
              >
                <span className="line-clamp-1">{review.product.name}</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <p className="text-muted-foreground">Unavailable</p>
            )}
          </div>

          <div className="space-y-1 rounded-lg border border-border bg-card p-3 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-muted-foreground">
              <User className="size-3.5" aria-hidden="true" />
              Customer account
            </p>
            {review.customer ? (
              <Link
                href={`/users/${review.customer.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-medium text-foreground hover:text-brand"
              >
                <span className="truncate">
                  {review.customer.fullName || review.customer.email}
                </span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <p className="text-muted-foreground">Admin-added (no user)</p>
            )}
          </div>

          <div className="space-y-1 rounded-lg border border-border bg-card p-3 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-muted-foreground">
              <ShoppingBag className="size-3.5" aria-hidden="true" />
              Verified order
            </p>
            {review.order ? (
              <Link
                href={`/orders/${review.order.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-mono font-medium text-foreground hover:text-brand"
              >
                <span>{review.order.orderNumber}</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <p className="text-muted-foreground">No order linked</p>
            )}
          </div>
        </div>

        {/* Inline Moderation Panel */}
        {canModerate ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                Moderation decision &amp; internal note
              </p>
              <span className="text-[0.7rem] tabular-nums text-muted-foreground">
                {noteDraft.length}/{MAX_MODERATION_NOTE_LENGTH} chars
              </span>
            </div>

            <Textarea
              rows={2}
              maxLength={MAX_MODERATION_NOTE_LENGTH}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              disabled={moderateMutation.isPending}
              placeholder="Optional internal note explaining approval or rejection..."
              aria-label="Internal moderation note"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={moderateMutation.isPending}
                onClick={() => handleQuickModerate("approved")}
                className="cursor-pointer bg-success text-success-foreground hover:bg-success/90"
              >
                {moderateMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                )}
                Approve
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={moderateMutation.isPending}
                onClick={() => handleQuickModerate("rejected")}
                className="cursor-pointer"
              >
                <XCircle className="size-3.5" aria-hidden="true" />
                Reject
              </Button>
              {review.status !== "pending" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={moderateMutation.isPending}
                  onClick={() => handleQuickModerate("pending")}
                  className="cursor-pointer"
                >
                  <Clock className="size-3.5" aria-hidden="true" />
                  Move to pending
                </Button>
              ) : null}
            </div>
          </div>
        ) : review.moderationNote ? (
          <div className="rounded-lg border border-border bg-muted/25 p-3 text-xs">
            <p className="font-medium text-foreground">Moderation note</p>
            <p className="mt-1 text-muted-foreground">{review.moderationNote}</p>
          </div>
        ) : null}

        {/* Audit Attribution */}
        <dl className="grid gap-2 rounded-lg border border-border bg-muted/15 p-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Moderated by</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {formatAdminName(review.moderatedByAdmin)}
            </dd>
            {review.moderatedAt ? (
              <dd className="text-[0.68rem] tabular-nums text-muted-foreground">
                {formatDateTime(review.moderatedAt)}
              </dd>
            ) : null}
          </div>
          <div>
            <dt className="text-muted-foreground">Created by admin</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {formatAdminName(review.createdByAdmin)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last updated by</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {formatAdminName(review.updatedByAdmin)}
            </dd>
          </div>
        </dl>
      </div>

      <DialogFooter className="shrink-0 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {canEditAdminReview ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(review);
              }}
              className="cursor-pointer"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit review
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onDelete(review);
              }}
              className="cursor-pointer text-destructive hover:border-destructive/40 hover:bg-destructive-muted hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete
            </Button>
          ) : null}
        </div>
        <DialogClose
          render={
            <Button type="button" variant="outline" className="cursor-pointer">
              Close
            </Button>
          }
        />
      </DialogFooter>
    </>
  );
}

export function ReviewDetailModal({
  open,
  onOpenChange,
  reviewId,
  canModerate,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: ReviewDetailModalProps) {
  const detailQuery = useReviewDetailQuery(
    reviewId ?? "",
    open && Boolean(reviewId)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="modal"
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden p-0"
      >
        {detailQuery.isLoading ? (
          <div className="space-y-4 p-6" aria-label="Loading review details">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
          </div>
        ) : detailQuery.isError || !detailQuery.data ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load review"
              message={
                detailQuery.error instanceof ApiError
                  ? detailQuery.error.message
                  : "Review details could not be loaded."
              }
              onRetry={() => detailQuery.refetch()}
            />
          </div>
        ) : (
          <ReviewDetailBody
            key={detailQuery.data.id}
            review={detailQuery.data}
            canModerate={canModerate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={onEdit}
            onDelete={onDelete}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
