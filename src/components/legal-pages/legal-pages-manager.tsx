"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  FilePenLine,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AccessDenied } from "@/components/auth/access-denied";
import { RoleGate } from "@/components/auth/role-gate";
import { CopyButton } from "@/components/common/copy-button";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import { LegalPageStatusBadge } from "@/components/legal-pages/legal-page-badges";
import {
  DeleteLegalPageDialog,
  TogglePublishLegalPageDialog,
} from "@/components/legal-pages/legal-page-dialogs";
import { LegalPagePreviewModal } from "@/components/legal-pages/legal-page-preview-modal";
import { LegalPageSummaryStrip } from "@/components/legal-pages/legal-page-summary-strip";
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
import {
  useLegalPagesQuery,
  useLegalPagesSummaryQuery,
  useReorderLegalPagesMutation,
} from "@/hooks/use-legal-pages";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import {
  LEGAL_PAGE_SORT_PRESETS,
  LEGAL_PAGE_STATUS_LABELS,
  LEGAL_PAGE_STATUS_OPTIONS,
  type LegalPageSortPresetKey,
} from "@/lib/legal-pages/schemas";
import type { LegalPageListItem, LegalPageStatus } from "@/types/legal-page";

function LegalPagesSkeleton() {
  return (
    <div className="divide-y divide-border" aria-label="Loading legal pages">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-72" />
          </div>
          <Skeleton className="hidden h-5 w-24 sm:block" />
          <Skeleton className="hidden h-5 w-24 md:block" />
          <Skeleton className="h-7 w-12" />
        </div>
      ))}
    </div>
  );
}

function LegalPageActionsMenu({
  page,
  canUpdate,
  canPublish,
  canDelete,
  onPreview,
  onTogglePublish,
  onDelete,
}: {
  page: LegalPageListItem;
  canUpdate: boolean;
  canPublish: boolean;
  canDelete: boolean;
  onPreview: (page: LegalPageListItem) => void;
  onTogglePublish: (
    page: LegalPageListItem,
    nextStatus: LegalPageStatus
  ) => void;
  onDelete: (page: LegalPageListItem) => void;
}) {
  const router = useRouter();

  const handleCopySlug = async () => {
    try {
      await navigator.clipboard.writeText(`/legal/${page.slug}`);
      toast.success(`Copied "/legal/${page.slug}".`);
    } catch {
      toast.error("Unable to copy page path.");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${page.title}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => router.push(`/legal-pages/${page.id}`)}
        >
          {canUpdate ? (
            <>
              <Pencil
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              Edit page
            </>
          ) : (
            <>
              <Eye
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              View document
            </>
          )}
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => onPreview(page)}>
          <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Preview storefront
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleCopySlug}>
          <Copy
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          Copy /legal/{page.slug}
        </DropdownMenuItem>

        {canPublish ? (
          <>
            <DropdownMenuSeparator />
            {page.status === "draft" ? (
              <DropdownMenuItem
                onClick={() => onTogglePublish(page, "published")}
              >
                <CheckCircle2
                  className="size-3.5 text-success"
                  aria-hidden="true"
                />
                Publish live
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onTogglePublish(page, "draft")}>
                <FilePenLine
                  className="size-3.5 text-warning"
                  aria-hidden="true"
                />
                Move to draft
              </DropdownMenuItem>
            )}
          </>
        ) : null}

        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(page)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete page
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LegalPagesManager() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const canRead = hasPermission("legal:read");
  const canUpdate = hasPermission("legal:update");
  const canPublish = hasPermission("legal:publish");
  const canDelete = hasPermission("legal:delete");
  const hasAnyWrite = hasAnyPermission([
    "legal:create",
    "legal:update",
    "legal:publish",
    "legal:delete",
  ]);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | LegalPageStatus>("");
  const [sortPreset, setSortPreset] =
    useState<LegalPageSortPresetKey>("order_asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [previewPageId, setPreviewPageId] = useState<string | null>(null);
  const [publishTarget, setPublishTarget] = useState<{
    page: LegalPageListItem;
    nextStatus: LegalPageStatus;
  } | null>(null);
  const [deletingPage, setDeletingPage] = useState<LegalPageListItem | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeSort = LEGAL_PAGE_SORT_PRESETS[sortPreset];

  const summaryQuery = useLegalPagesSummaryQuery(canRead);
  const pagesQuery = useLegalPagesQuery(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      sortBy: activeSort.sortBy,
      sortOrder: activeSort.sortOrder,
    },
    canRead
  );
  const reorderMutation = useReorderLegalPagesMutation();

  if (!canRead) {
    return (
      <AccessDenied
        title="Legal pages access restricted"
        description="You need the legal:read permission to inspect storefront legal and policy pages."
        requiredPermissions={["legal:read"]}
      />
    );
  }

  const items = pagesQuery.data?.legalPages ?? [];
  const pagination = pagesQuery.data?.pagination ?? {
    page,
    limit,
    totalItems: 0,
    totalPages: 1,
  };

  const canReorder =
    canUpdate &&
    sortPreset === "order_asc" &&
    debouncedSearch === "" &&
    statusFilter === "" &&
    items.length > 1;

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!canReorder || reorderMutation.isPending) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const baseOffset = (pagination.page - 1) * pagination.limit;
    const payload = reordered.map((item, idx) => ({
      id: item.id,
      sortOrder: baseOffset + idx,
    }));

    await reorderMutation.mutateAsync(payload);
  };

  const hasActiveFilters =
    debouncedSearch !== "" ||
    statusFilter !== "" ||
    sortPreset !== "order_asc";

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setSortPreset("order_asc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Legal Pages"
        description="Author, format, preview, reorder, and publish storefront legal and compliance documents without writing HTML."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="muted" className="tabular-nums">
              {pagination.totalItems} total
            </Badge>
            {!hasAnyWrite ? (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Read-only access
              </Badge>
            ) : null}
          </div>
        }
        actions={
          <RoleGate requiredPermissions={["legal:create"]}>
            <Link
              href="/legal-pages/new"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" aria-hidden="true" />
              New legal page
            </Link>
          </RoleGate>
        }
      />

      <LegalPageSummaryStrip
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        onQuickFilterStatus={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
      />

      <Card className="overflow-hidden">
        {/* Filter & Sort Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, slug, or summary..."
              aria-label="Search legal pages"
              className="pr-8 pl-9"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by publish status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as "" | LegalPageStatus);
                setPage(1);
              }}
              className="h-9 w-auto min-w-[132px]"
            >
              <option value="">All statuses</option>
              {LEGAL_PAGE_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {LEGAL_PAGE_STATUS_LABELS[status]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Sort legal pages"
              value={sortPreset}
              onChange={(event) => {
                setSortPreset(event.target.value as LegalPageSortPresetKey);
                setPage(1);
              }}
              className="h-9 w-auto min-w-[148px]"
            >
              {(
                Object.keys(LEGAL_PAGE_SORT_PRESETS) as LegalPageSortPresetKey[]
              ).map((key) => (
                <option key={key} value={key}>
                  {LEGAL_PAGE_SORT_PRESETS[key].label}
                </option>
              ))}
            </Select>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 cursor-pointer gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {/* Content States */}
        {pagesQuery.isLoading ? (
          <LegalPagesSkeleton />
        ) : pagesQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load legal pages"
              message={
                pagesQuery.error instanceof ApiError
                  ? pagesQuery.error.message
                  : "Something went wrong while fetching legal pages."
              }
              onRetry={() => pagesQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Scale className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "No legal pages match your filters"
                  : "No legal pages created yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing your search or status filters."
                  : "Create your first legal or policy page using the blank rich-text editor."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="cursor-pointer"
                  >
                    Clear filters
                  </Button>
                ) : (
                  <RoleGate requiredPermissions={["legal:create"]}>
                    <Link
                      href="/legal-pages/new"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Create legal page
                    </Link>
                  </RoleGate>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Document &amp; excerpt</th>
                    <th className="px-3.5 py-3">URL slug</th>
                    <th className="px-3.5 py-3">Status</th>
                    <th className="px-3.5 py-3">Order</th>
                    <th className="px-3.5 py-3">Updated</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {items.map((item, index) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="max-w-[340px] px-4 py-3.5 align-middle">
                        <Link
                          href={`/legal-pages/${item.id}`}
                          className="block truncate font-semibold text-foreground transition-colors hover:text-brand hover:underline"
                        >
                          {item.title}
                        </Link>
                        {item.summary || item.excerpt ? (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-4.5 text-muted-foreground">
                            {item.summary || item.excerpt}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs italic text-muted-foreground">
                            No content written yet
                          </p>
                        )}
                        <p className="mt-1 tabular-nums text-[0.68rem] text-muted-foreground">
                          {item.wordCount} word{item.wordCount === 1 ? "" : "s"}
                        </p>
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                            /legal/{item.slug}
                          </code>
                          <CopyButton
                            value={`/legal/${item.slug}`}
                            ariaLabel={`Copy path for ${item.title}`}
                            toastMessage={`Copied "/legal/${item.slug}"`}
                          />
                        </div>
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <LegalPageStatusBadge status={item.status} />
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="tabular-nums text-xs"
                          >
                            #{item.sortOrder}
                          </Badge>
                          {canReorder ? (
                            <div className="flex items-center gap-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Move ${item.title} up`}
                                disabled={
                                  index === 0 || reorderMutation.isPending
                                }
                                onClick={() => handleMove(index, -1)}
                                className="size-7 cursor-pointer"
                              >
                                <ArrowUp
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Move ${item.title} down`}
                                disabled={
                                  index === items.length - 1 ||
                                  reorderMutation.isPending
                                }
                                onClick={() => handleMove(index, 1)}
                                className="size-7 cursor-pointer"
                              >
                                <ArrowDown
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <p className="tabular-nums text-xs text-foreground">
                          {formatDateTime(item.updatedAt, "—")}
                        </p>
                        {item.updatedByAdmin ? (
                          <p className="text-[0.7rem] text-muted-foreground">
                            by{" "}
                            {item.updatedByAdmin.fullName ||
                              item.updatedByAdmin.email}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-right">
                        <LegalPageActionsMenu
                          page={item}
                          canUpdate={canUpdate}
                          canPublish={canPublish}
                          canDelete={canDelete}
                          onPreview={(p) => setPreviewPageId(p.id)}
                          onTogglePublish={(p, nextStatus) =>
                            setPublishTarget({ page: p, nextStatus })
                          }
                          onDelete={setDeletingPage}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-border lg:hidden">
              {items.map((item) => (
                <div key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/legal-pages/${item.id}`}
                        className="block truncate text-sm font-semibold text-foreground hover:text-brand hover:underline"
                      >
                        {item.title}
                      </Link>
                      <code className="inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] text-muted-foreground">
                        /legal/{item.slug}
                      </code>
                    </div>

                    <LegalPageActionsMenu
                      page={item}
                      canUpdate={canUpdate}
                      canPublish={canPublish}
                      canDelete={canDelete}
                      onPreview={(p) => setPreviewPageId(p.id)}
                      onTogglePublish={(p, nextStatus) =>
                        setPublishTarget({ page: p, nextStatus })
                      }
                      onDelete={setDeletingPage}
                    />
                  </div>

                  {item.summary || item.excerpt ? (
                    <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {item.summary || item.excerpt}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <LegalPageStatusBadge status={item.status} />
                    <Badge variant="outline" className="tabular-nums text-xs">
                      Order #{item.sortOrder}
                    </Badge>
                    <Badge variant="muted" className="tabular-nums text-xs">
                      {item.wordCount} words
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <PaginationBar
              page={pagination.page}
              limit={pagination.limit}
              totalItems={pagination.totalItems}
              totalPages={pagination.totalPages}
              itemLabelSingular="legal page"
              itemLabelPlural="legal pages"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      <LegalPagePreviewModal
        open={previewPageId !== null}
        pageId={previewPageId}
        canUpdate={canUpdate}
        onClose={() => setPreviewPageId(null)}
      />

      <TogglePublishLegalPageDialog
        target={publishTarget}
        onClose={() => setPublishTarget(null)}
      />

      <DeleteLegalPageDialog
        page={deletingPage}
        onClose={() => setDeletingPage(null)}
      />
    </div>
  );
}
