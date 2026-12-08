"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { AccessDenied } from "@/components/auth/access-denied";
import { RoleGate } from "@/components/auth/role-gate";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import {
  ReviewSourceBadge,
  ReviewStatusBadge,
  StarRatingDisplay,
  VerifiedPurchaseBadge,
} from "@/components/reviews/review-badges";
import { ReviewDetailModal } from "@/components/reviews/review-detail-modal";
import { ReviewFormModal } from "@/components/reviews/review-form-modal";
import { ReviewModerateModal } from "@/components/reviews/review-moderate-modal";
import { ReviewSummaryStrip } from "@/components/reviews/review-summary-strip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useProductsQuery } from "@/hooks/use-products";
import {
  useDeleteReviewMutation,
  useModerateReviewMutation,
  useReviewsQuery,
  useReviewsSummaryQuery,
} from "@/hooks/use-reviews";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import {
  REVIEW_SORT_PRESETS,
  type ReviewSortPresetKey,
} from "@/lib/reviews/schemas";
import { cn } from "@/lib/utils";
import type {
  AdminReview,
  ReviewSource,
  ReviewStatus,
} from "@/types/review";

function ReviewsSkeleton() {
  return (
    <div className="divide-y divide-border" aria-label="Loading reviews">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="space-y-2">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-3 w-80" />
          </div>
          <Skeleton className="hidden h-5 w-24 md:block" />
          <Skeleton className="hidden h-5 w-20 sm:block" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>
  );
}

function ReviewActionsMenu({
  review,
  canModerate,
  canUpdate,
  canDelete,
  onInspect,
  onModerate,
  onEdit,
  onDelete,
}: {
  review: AdminReview;
  canModerate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onInspect: (review: AdminReview) => void;
  onModerate: (review: AdminReview, targetStatus: ReviewStatus) => void;
  onEdit: (review: AdminReview) => void;
  onDelete: (review: AdminReview) => void;
}) {
  const canEditAdminReview = canUpdate && review.source === "admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for review by ${review.reviewerName}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onInspect(review)}>
          <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Inspect review
        </DropdownMenuItem>

        {canModerate ? (
          <>
            <DropdownMenuSeparator />
            {review.status !== "approved" ? (
              <DropdownMenuItem onClick={() => onModerate(review, "approved")}>
                <Check className="size-3.5 text-success" aria-hidden="true" />
                Approve
              </DropdownMenuItem>
            ) : null}
            {review.status !== "rejected" ? (
              <DropdownMenuItem onClick={() => onModerate(review, "rejected")}>
                <X className="size-3.5 text-destructive" aria-hidden="true" />
                Reject
              </DropdownMenuItem>
            ) : null}
            {review.status !== "pending" ? (
              <DropdownMenuItem onClick={() => onModerate(review, "pending")}>
                <RotateCcw
                  className="size-3.5 text-warning"
                  aria-hidden="true"
                />
                Move to pending
              </DropdownMenuItem>
            ) : null}
          </>
        ) : null}

        {canEditAdminReview ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onEdit(review)}>
              <Pencil
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              Edit admin review
            </DropdownMenuItem>
          </>
        ) : null}

        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(review)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete review
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ReviewsManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasPermission } = useAuth();

  const canRead = hasPermission("reviews:read");
  const canCreate = hasPermission("reviews:create");
  const canUpdate = hasPermission("reviews:update");
  const canModerate = hasPermission("reviews:moderate");
  const canDelete = hasPermission("reviews:delete");
  const canReadProducts = hasPermission("products:read");
  const hasAnyWrite = canCreate || canUpdate || canModerate || canDelete;

  const urlProductId = searchParams.get("productId")?.trim() ?? "";
  const urlUserId = searchParams.get("userId")?.trim() ?? "";
  const urlOrderId = searchParams.get("orderId")?.trim() ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState<"" | ReviewStatus>("");
  const [sourceFilter, setSourceFilter] = useState<"" | ReviewSource>("");
  const [ratingFilter, setRatingFilter] = useState<string>("");
  const [verifiedOnlyFilter, setVerifiedOnlyFilter] = useState<
    "" | "true" | "false"
  >("");
  const [withImagesOnly, setWithImagesOnly] = useState(false);
  const [sortPreset, setSortPreset] = useState<ReviewSortPresetKey>("newest");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [inspectingReviewId, setInspectingReviewId] = useState<string | null>(
    null
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<AdminReview | null>(null);
  const [moderatingState, setModeratingState] = useState<{
    review: AdminReview;
    targetStatus: ReviewStatus;
  } | null>(null);
  const [deletingReview, setDeletingReview] = useState<AdminReview | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const productFilter = selectedProductId ?? urlProductId;
  const sortConfig = REVIEW_SORT_PRESETS[sortPreset];
  const parsedRating = ratingFilter ? Number(ratingFilter) : undefined;

  const summaryQuery = useReviewsSummaryQuery(
    productFilter || undefined,
    canRead
  );
  const reviewsQuery = useReviewsQuery(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      productId: productFilter || undefined,
      userId: urlUserId || undefined,
      orderId: urlOrderId || undefined,
      status: statusFilter || undefined,
      source: sourceFilter || undefined,
      rating: parsedRating,
      verifiedOnly:
        verifiedOnlyFilter === "true"
          ? true
          : verifiedOnlyFilter === "false"
            ? false
            : undefined,
      withImages: withImagesOnly ? true : undefined,
      sortBy: sortConfig.sortBy,
      sortOrder: sortConfig.sortOrder,
    },
    canRead
  );

  const productsQuery = useProductsQuery(
    { page: 1, limit: 100, sortBy: "name", sortOrder: "asc" },
    canRead && canReadProducts
  );

  const quickModerateMutation = useModerateReviewMutation();
  const deleteMutation = useDeleteReviewMutation();

  const clearUrlScopeParam = (key: "productId" | "userId" | "orderId") => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `/reviews?${qs}` : "/reviews");
  };

  if (!canRead) {
    return (
      <AccessDenied
        title="Reviews access restricted"
        description="You need the reviews:read permission to view product rating summaries and moderate customer feedback."
        requiredPermissions={["reviews:read"]}
      />
    );
  }

  const items = reviewsQuery.data?.items ?? [];
  const pagination = reviewsQuery.data?.pagination;
  const summary = summaryQuery.data;

  const hasActiveFilters =
    debouncedSearch !== "" ||
    productFilter !== "" ||
    urlUserId !== "" ||
    urlOrderId !== "" ||
    statusFilter !== "" ||
    sourceFilter !== "" ||
    ratingFilter !== "" ||
    verifiedOnlyFilter !== "" ||
    withImagesOnly ||
    sortPreset !== "newest";

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedProductId(null);
    setStatusFilter("");
    setSourceFilter("");
    setRatingFilter("");
    setVerifiedOnlyFilter("");
    setWithImagesOnly(false);
    setSortPreset("newest");
    setPage(1);
    if (urlProductId || urlUserId || urlOrderId) {
      router.replace("/reviews");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingReview) return;
    await deleteMutation.mutateAsync(deletingReview.id);
    setDeletingReview(null);
  };

  const statusTabs: {
    value: "" | ReviewStatus;
    label: string;
    count?: number;
  }[] = [
    { value: "", label: "All", count: summary?.counts.totalReviews },
    {
      value: "pending",
      label: "Pending",
      count: summary?.counts.pendingReviews,
    },
    {
      value: "approved",
      label: "Approved",
      count: summary?.counts.approvedReviews,
    },
    {
      value: "rejected",
      label: "Rejected",
      count: summary?.counts.rejectedReviews,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ratings & Reviews"
        description="Moderate customer feedback, inspect verified purchase photos, and manage genuine admin-added product reviews."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            {pagination ? (
              <Badge variant="muted" className="tabular-nums">
                {pagination.totalItems} reviews
              </Badge>
            ) : null}
            {!hasAnyWrite ? (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Read-only
              </Badge>
            ) : null}
          </div>
        }
        actions={
          <RoleGate requiredPermissions={["reviews:create"]}>
            <Button
              type="button"
              onClick={() => {
                setEditingReview(null);
                setFormOpen(true);
              }}
              className="h-9 cursor-pointer shadow-[var(--shadow-xs)]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add review
            </Button>
          </RoleGate>
        }
      />

      {/* KPI & Star Rating Distribution Strip */}
      <ReviewSummaryStrip
        summary={summary}
        isLoading={summaryQuery.isLoading}
        isScopedByProduct={Boolean(productFilter)}
        activeRating={parsedRating}
        activeStatus={statusFilter}
        activeSource={sourceFilter}
        activeWithImages={withImagesOnly}
        onQuickFilterAll={handleResetFilters}
        onQuickFilterStatus={(nextStatus) => {
          setStatusFilter((prev) => (prev === nextStatus ? "" : nextStatus));
          setPage(1);
        }}
        onQuickFilterRating={(stars) => {
          const next = String(stars);
          setRatingFilter((prev) => (prev === next ? "" : next));
          setPage(1);
        }}
        onQuickFilterSource={(source) => {
          setSourceFilter((prev) => (prev === source ? "" : source));
          setPage(1);
        }}
        onQuickFilterWithImages={() => {
          setWithImagesOnly((prev) => !prev);
          setPage(1);
        }}
      />

      {/* Active Cross-Navigation Scope Chips */}
      {urlUserId || urlOrderId ? (
        <div className="flex flex-wrap items-center gap-2">
          {urlUserId ? (
            <Badge variant="brand" className="gap-1.5 py-1 pl-2.5 pr-1.5">
              <span>Customer: {urlUserId.slice(0, 8)}…</span>
              <button
                type="button"
                onClick={() => clearUrlScopeParam("userId")}
                aria-label="Clear customer filter"
                className="cursor-pointer rounded-full p-0.5 hover:bg-background/40"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </Badge>
          ) : null}
          {urlOrderId ? (
            <Badge variant="brand" className="gap-1.5 py-1 pl-2.5 pr-1.5">
              <span>Order: {urlOrderId.slice(0, 8)}…</span>
              <button
                type="button"
                onClick={() => clearUrlScopeParam("orderId")}
                aria-label="Clear order filter"
                className="cursor-pointer rounded-full p-0.5 hover:bg-background/40"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </Badge>
          ) : null}
        </div>
      ) : null}

      {/* Main Directory Card */}
      <Card>
        {/* Status Segmented Tabs & Search / Filter Toolbar */}
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter reviews by moderation status"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1"
            >
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setStatusFilter(tab.value);
                      setPage(1);
                    }}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-card text-foreground shadow-[var(--shadow-xs)]"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === "number" ? (
                      <span
                        className={cn(
                          "tabular-nums text-[0.68rem]",
                          active ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 cursor-pointer text-xs text-muted-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters
              </Button>
            ) : null}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.6fr)_repeat(3,minmax(150px,1fr))]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reviewer, title, comment, product..."
                aria-label="Search reviews"
                className="pl-9 pr-9"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {canReadProducts ? (
              <Select
                aria-label="Filter by product"
                value={productFilter}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setSelectedProductId(nextVal || null);
                  setPage(1);
                  if (urlProductId && !nextVal) {
                    clearUrlScopeParam("productId");
                  }
                }}
              >
                <option value="">All products</option>
                {(productsQuery.data?.items ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            ) : null}

            <Select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as "" | ReviewSource);
                setPage(1);
              }}
            >
              <option value="">All sources</option>
              <option value="customer">Customer</option>
              <option value="admin">Admin-added</option>
            </Select>

            <Select
              aria-label="Filter by star rating"
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              aria-label="Filter verified purchases"
              value={verifiedOnlyFilter}
              onChange={(e) => {
                setVerifiedOnlyFilter(
                  e.target.value as "" | "true" | "false"
                );
                setPage(1);
              }}
              className="sm:w-40"
            >
              <option value="">All buyers</option>
              <option value="true">Verified only</option>
              <option value="false">Unverified</option>
            </Select>

            <Select
              aria-label="Sort reviews"
              value={sortPreset}
              onChange={(e) => {
                setSortPreset(e.target.value as ReviewSortPresetKey);
                setPage(1);
              }}
              className="sm:w-44"
            >
              {Object.entries(REVIEW_SORT_PRESETS).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => {
                setWithImagesOnly((prev) => !prev);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                withImagesOnly
                  ? "border-brand bg-brand-muted text-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              <Camera className="size-3.5" aria-hidden="true" />
              With customer photos only
            </button>
          </div>
        </div>

        {/* Loading / Error / Empty / Data */}
        {reviewsQuery.isLoading ? (
          <ReviewsSkeleton />
        ) : reviewsQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load reviews"
              message={
                reviewsQuery.error instanceof ApiError
                  ? reviewsQuery.error.message
                  : "Review directory could not be fetched."
              }
              onRetry={() => reviewsQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Star className="size-6" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "No reviews match current filters"
                  : "No reviews recorded yet"
              }
              description={
                hasActiveFilters
                  ? "Adjust your search terms or clear active filters to inspect more customer feedback."
                  : "Customer product reviews awaiting moderation and admin-added feedback will appear here."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetFilters}
                    className="cursor-pointer"
                  >
                    Clear filters
                  </Button>
                ) : canCreate ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setEditingReview(null);
                      setFormOpen(true);
                    }}
                    className="cursor-pointer"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Add first review
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <ul className="divide-y divide-border md:hidden">
              {items.map((review) => (
                <li key={review.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StarRatingDisplay
                          rating={review.rating}
                          size="xs"
                          showValue
                        />
                        <ReviewStatusBadge status={review.status} />
                      </div>
                      <p className="truncate text-sm font-semibold text-foreground">
                        {review.product?.name ?? "Deleted product"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        By {review.reviewerName}
                        {review.reviewerLocation
                          ? ` · ${review.reviewerLocation}`
                          : ""}
                      </p>
                    </div>
                    <ReviewActionsMenu
                      review={review}
                      canModerate={canModerate}
                      canUpdate={canUpdate}
                      canDelete={canDelete}
                      onInspect={(r) => setInspectingReviewId(r.id)}
                      onModerate={(r, targetStatus) =>
                        setModeratingState({ review: r, targetStatus })
                      }
                      onEdit={(r) => {
                        setEditingReview(r);
                        setFormOpen(true);
                      }}
                      onDelete={setDeletingReview}
                    />
                  </div>

                  {review.title ? (
                    <p className="text-xs font-medium text-foreground">
                      {review.title}
                    </p>
                  ) : null}
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {review.comment}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[0.7rem]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ReviewSourceBadge source={review.source} />
                      {review.isVerifiedPurchase ? (
                        <VerifiedPurchaseBadge />
                      ) : null}
                      {review.hasImages ? (
                        <Badge variant="outline" className="gap-1">
                          <Camera className="size-2.5" aria-hidden="true" />
                          {review.images.length}
                        </Badge>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setInspectingReviewId(review.id)}
                      className="h-7 cursor-pointer px-2 text-xs"
                    >
                      Inspect
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop Operational Table (md+) */}
            <div
              className={cn(
                "hidden overflow-x-auto transition-opacity md:block",
                reviewsQuery.isFetching && "opacity-70"
              )}
            >
              <table className="w-full min-w-[820px] border-collapse text-left text-[0.84375rem]">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-medium text-muted-foreground">
                    <th scope="col" className="px-5 py-3">
                      Product &amp; Reviewer
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Rating &amp; Feedback
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Submitted
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((review) => (
                    <tr
                      key={review.id}
                      className="group transition-colors hover:bg-muted/30"
                    >
                      <td className="max-w-[260px] px-5 py-3.5 align-top">
                        <div className="space-y-1">
                          {review.product ? (
                            <Link
                              href={`/products/${review.product.id}`}
                              className="line-clamp-1 font-semibold text-foreground transition-colors hover:text-brand"
                            >
                              {review.product.name}
                            </Link>
                          ) : (
                            <span className="font-semibold text-muted-foreground">
                              Unavailable product
                            </span>
                          )}
                          <p className="truncate text-xs font-medium text-foreground/85">
                            {review.reviewerName}
                            {review.reviewerLocation ? (
                              <span className="font-normal text-muted-foreground">
                                {" "}
                                · {review.reviewerLocation}
                              </span>
                            ) : null}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <ReviewSourceBadge source={review.source} />
                            {review.isVerifiedPurchase ? (
                              <VerifiedPurchaseBadge />
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-[360px] px-4 py-3.5 align-top">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StarRatingDisplay
                              rating={review.rating}
                              size="xs"
                              showValue
                            />
                            {review.hasImages ? (
                              <Badge
                                variant="outline"
                                className="gap-1 px-1.5 py-0 text-[0.65rem] tabular-nums"
                              >
                                <Camera
                                  className="size-2.5"
                                  aria-hidden="true"
                                />
                                {review.images.length} photo
                                {review.images.length === 1 ? "" : "s"}
                              </Badge>
                            ) : null}
                          </div>
                          {review.title ? (
                            <p className="line-clamp-1 text-xs font-semibold text-foreground">
                              {review.title}
                            </p>
                          ) : null}
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {review.comment}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="space-y-1">
                          <ReviewStatusBadge status={review.status} />
                          {review.moderationNote ? (
                            <p
                              title={review.moderationNote}
                              className="line-clamp-1 max-w-[170px] text-[0.7rem] text-muted-foreground"
                            >
                              Note: {review.moderationNote}
                            </p>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs tabular-nums text-muted-foreground">
                        <p>{formatDateTime(review.createdAt, "—")}</p>
                        {review.moderatedByAdmin ? (
                          <p className="mt-0.5 text-[0.68rem]">
                            By{" "}
                            {review.moderatedByAdmin.fullName ||
                              review.moderatedByAdmin.email}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-5 py-3.5 text-right align-top">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canModerate && review.status === "pending" ? (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                title="Approve review"
                                aria-label={`Approve review by ${review.reviewerName}`}
                                disabled={quickModerateMutation.isPending}
                                onClick={() =>
                                  quickModerateMutation.mutate({
                                    id: review.id,
                                    input: {
                                      status: "approved",
                                      moderationNote: review.moderationNote,
                                    },
                                  })
                                }
                                className="cursor-pointer border-success/35 text-success hover:bg-success-muted hover:text-success"
                              >
                                <Check
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                title="Reject review"
                                aria-label={`Reject review by ${review.reviewerName}`}
                                disabled={quickModerateMutation.isPending}
                                onClick={() =>
                                  setModeratingState({
                                    review,
                                    targetStatus: "rejected",
                                  })
                                }
                                className="cursor-pointer border-destructive/35 text-destructive hover:bg-destructive-muted hover:text-destructive"
                              >
                                <X className="size-3.5" aria-hidden="true" />
                              </Button>
                            </>
                          ) : null}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Inspect review by ${review.reviewerName}`}
                            onClick={() => setInspectingReviewId(review.id)}
                            className="cursor-pointer"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>

                          <ReviewActionsMenu
                            review={review}
                            canModerate={canModerate}
                            canUpdate={canUpdate}
                            canDelete={canDelete}
                            onInspect={(r) => setInspectingReviewId(r.id)}
                            onModerate={(r, targetStatus) =>
                              setModeratingState({ review: r, targetStatus })
                            }
                            onEdit={(r) => {
                              setEditingReview(r);
                              setFormOpen(true);
                            }}
                            onDelete={setDeletingReview}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination ? (
              <div className="border-t border-border px-4 py-3">
                <PaginationBar
                  page={pagination.page}
                  limit={pagination.limit}
                  totalItems={pagination.totalItems}
                  totalPages={pagination.totalPages}
                  itemLabelSingular="review"
                  itemLabelPlural="reviews"
                  pageSizeOptions={[10, 20, 50]}
                  onPageChange={setPage}
                  onLimitChange={(nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  }}
                />
              </div>
            ) : null}
          </>
        )}
      </Card>

      {/* Modals */}
      <ReviewDetailModal
        open={Boolean(inspectingReviewId)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setInspectingReviewId(null);
        }}
        reviewId={inspectingReviewId}
        canModerate={canModerate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onEdit={(review) => {
          setEditingReview(review);
          setFormOpen(true);
        }}
        onDelete={setDeletingReview}
      />

      <ReviewFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        review={editingReview}
        canModerate={canModerate}
        defaultProductId={productFilter || undefined}
      />

      <ReviewModerateModal
        open={Boolean(moderatingState)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setModeratingState(null);
        }}
        review={moderatingState?.review ?? null}
        initialStatus={moderatingState?.targetStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingReview)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleteMutation.isPending) {
            setDeletingReview(null);
          }
        }}
        title="Delete review?"
        description={
          deletingReview
            ? `This will remove ${deletingReview.reviewerName}'s review from moderation and storefront rating calculations, and delete any attached Cloudinary review images.`
            : ""
        }
        confirmLabel="Delete review"
        pendingLabel="Deleting..."
        variant="destructive"
        pending={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
