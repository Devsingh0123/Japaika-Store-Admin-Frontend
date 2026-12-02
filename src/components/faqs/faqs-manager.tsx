"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleHelp,
  Eye,
  FilePenLine,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { AccessDenied } from "@/components/auth/access-denied";
import { RoleGate } from "@/components/auth/role-gate";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DeleteFaqDialog,
  TogglePublishFaqDialog,
} from "@/components/faqs/faq-dialogs";
import { FaqFormModal } from "@/components/faqs/faq-form-modal";
import { FaqPreviewModal } from "@/components/faqs/faq-preview-modal";
import { FaqSummaryStrip } from "@/components/faqs/faq-summary-strip";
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
  useFaqsQuery,
  useFaqsSummaryQuery,
  useReorderFaqsMutation,
} from "@/hooks/use-faqs";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import {
  FAQ_SORT_PRESETS,
  FAQ_STATUS_LABELS,
  FAQ_STATUS_OPTIONS,
  type FaqSortPresetKey,
} from "@/lib/faqs/schemas";
import type { FaqListItem, FaqStatus } from "@/types/faq";

const UNCATEGORIZED_FILTER_VALUE = "__uncategorized__";

function FaqsSkeleton() {
  return (
    <div className="divide-y divide-border" aria-label="Loading FAQs">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-80" />
          </div>
          <Skeleton className="hidden h-5 w-24 sm:block" />
          <Skeleton className="hidden h-5 w-20 md:block" />
          <Skeleton className="h-7 w-14" />
        </div>
      ))}
    </div>
  );
}

function FaqActionsMenu({
  faq,
  canUpdate,
  canPublish,
  canDelete,
  onEdit,
  onPreview,
  onTogglePublish,
  onDelete,
}: {
  faq: FaqListItem;
  canUpdate: boolean;
  canPublish: boolean;
  canDelete: boolean;
  onEdit: (faq: FaqListItem) => void;
  onPreview: (faq: FaqListItem) => void;
  onTogglePublish: (faq: FaqListItem, nextStatus: FaqStatus) => void;
  onDelete: (faq: FaqListItem) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${faq.question}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(faq)}>
          {canUpdate ? (
            <>
              <Pencil
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              Edit FAQ
            </>
          ) : (
            <>
              <Eye
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              View FAQ
            </>
          )}
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => onPreview(faq)}>
          <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
          Preview answer
        </DropdownMenuItem>

        {canPublish ? (
          <>
            <DropdownMenuSeparator />
            {faq.status === "draft" ? (
              <DropdownMenuItem
                onClick={() => onTogglePublish(faq, "published")}
              >
                <CheckCircle2
                  className="size-3.5 text-success"
                  aria-hidden="true"
                />
                Publish live
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onTogglePublish(faq, "draft")}>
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
              onClick={() => onDelete(faq)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete FAQ
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function FaqsManager() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const canRead = hasPermission("faqs:read");
  const canUpdate = hasPermission("faqs:update");
  const canPublish = hasPermission("faqs:publish");
  const canDelete = hasPermission("faqs:delete");
  const hasAnyWrite = hasAnyPermission([
    "faqs:create",
    "faqs:update",
    "faqs:publish",
    "faqs:delete",
  ]);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | FaqStatus>("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortPreset, setSortPreset] = useState<FaqSortPresetKey>("order_asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    faqId: string | null;
  }>({ open: false, mode: "create", faqId: null });
  const [previewFaqId, setPreviewFaqId] = useState<string | null>(null);
  const [publishTarget, setPublishTarget] = useState<{
    faq: FaqListItem;
    nextStatus: FaqStatus;
  } | null>(null);
  const [deletingFaq, setDeletingFaq] = useState<FaqListItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeSort = FAQ_SORT_PRESETS[sortPreset];
  const isUncategorizedSelected =
    categoryFilter === UNCATEGORIZED_FILTER_VALUE;

  const summaryQuery = useFaqsSummaryQuery(canRead);
  const faqsQuery = useFaqsQuery(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      uncategorized: isUncategorizedSelected ? true : undefined,
      category:
        categoryFilter !== "" && !isUncategorizedSelected
          ? categoryFilter
          : undefined,
      sortBy: activeSort.sortBy,
      sortOrder: activeSort.sortOrder,
    },
    canRead
  );
  const reorderMutation = useReorderFaqsMutation();

  const availableCategories = useMemo(() => {
    const base = summaryQuery.data?.categories ?? [];
    if (
      categoryFilter &&
      !isUncategorizedSelected &&
      !base.includes(categoryFilter)
    ) {
      return [...base, categoryFilter].sort((a, b) => a.localeCompare(b));
    }
    return base;
  }, [summaryQuery.data?.categories, categoryFilter, isUncategorizedSelected]);

  if (!canRead) {
    return (
      <AccessDenied
        title="FAQs access restricted"
        description="You need the faqs:read permission to inspect customer FAQs and help center entries."
        requiredPermissions={["faqs:read"]}
      />
    );
  }

  const items = faqsQuery.data?.faqs ?? [];
  const pagination = faqsQuery.data?.pagination ?? {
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
    categoryFilter === "" &&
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
    categoryFilter !== "" ||
    sortPreset !== "order_asc";

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setSortPreset("order_asc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="FAQs"
        description="Organize customer questions by category, write rich-text answers, reorder items, and manage publish state."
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
          <RoleGate requiredPermissions={["faqs:create"]}>
            <Button
              type="button"
              onClick={() =>
                setFormState({ open: true, mode: "create", faqId: null })
              }
              className="h-9 cursor-pointer"
            >
              <Plus className="size-4" aria-hidden="true" />
              New FAQ
            </Button>
          </RoleGate>
        }
      />

      <FaqSummaryStrip
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        onQuickFilterAll={handleResetFilters}
        onQuickFilterStatus={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
        onQuickFilterUncategorized={() => {
          setCategoryFilter(UNCATEGORIZED_FILTER_VALUE);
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
              placeholder="Search question, answer, or category..."
              aria-label="Search FAQs"
              className="pr-8 pl-9"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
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
                setStatusFilter(event.target.value as "" | FaqStatus);
                setPage(1);
              }}
              className="h-9 w-auto min-w-[132px]"
            >
              <option value="">All statuses</option>
              {FAQ_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {FAQ_STATUS_LABELS[status]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by FAQ category"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              className="h-9 w-auto min-w-[152px] max-w-[220px]"
            >
              <option value="">All categories</option>
              <option value={UNCATEGORIZED_FILTER_VALUE}>Uncategorized</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Sort FAQs"
              value={sortPreset}
              onChange={(event) => {
                setSortPreset(event.target.value as FaqSortPresetKey);
                setPage(1);
              }}
              className="h-9 w-auto min-w-[152px]"
            >
              {(Object.keys(FAQ_SORT_PRESETS) as FaqSortPresetKey[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {FAQ_SORT_PRESETS[key].label}
                  </option>
                )
              )}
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
        {faqsQuery.isLoading ? (
          <FaqsSkeleton />
        ) : faqsQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load FAQs"
              message={
                faqsQuery.error instanceof ApiError
                  ? faqsQuery.error.message
                  : "Something went wrong while fetching FAQs."
              }
              onRetry={() => faqsQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<CircleHelp className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "No FAQs match your filters"
                  : "No FAQs created yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing your search, status, or category filter."
                  : "Create your first FAQ entry with a clear question and formatted rich-text answer."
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
                  <RoleGate requiredPermissions={["faqs:create"]}>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setFormState({ open: true, mode: "create", faqId: null })
                      }
                      className="cursor-pointer"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Create FAQ
                    </Button>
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
                    <th className="px-4 py-3">Question &amp; answer excerpt</th>
                    <th className="px-3.5 py-3">Category</th>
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
                      <td className="max-w-[420px] px-4 py-3.5 align-middle">
                        <button
                          type="button"
                          onClick={() =>
                            setFormState({
                              open: true,
                              mode: "edit",
                              faqId: item.id,
                            })
                          }
                          className="block w-full cursor-pointer text-left font-semibold text-foreground transition-colors hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="line-clamp-2">{item.question}</span>
                        </button>
                        {item.excerpt ? (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-4.5 text-muted-foreground">
                            {item.excerpt}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs italic text-muted-foreground">
                            No answer written yet
                          </p>
                        )}
                        <p className="mt-1 tabular-nums text-[0.68rem] text-muted-foreground">
                          {item.characterCount} answer character
                          {item.characterCount === 1 ? "" : "s"}
                        </p>
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        {item.category ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter(item.category ?? "");
                              setPage(1);
                            }}
                            title={`Filter by ${item.category}`}
                            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Badge variant="muted" className="gap-1">
                              <Tag className="size-3" aria-hidden="true" />
                              {item.category}
                            </Badge>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter(UNCATEGORIZED_FILTER_VALUE);
                              setPage(1);
                            }}
                            title="Filter uncategorized FAQs"
                            className="cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Badge
                              variant="outline"
                              className="text-muted-foreground"
                            >
                              Uncategorized
                            </Badge>
                          </button>
                        )}
                      </td>

                      <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <StatusBadge
                          label={FAQ_STATUS_LABELS[item.status]}
                          tone={
                            item.status === "published" ? "success" : "warning"
                          }
                        />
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
                                aria-label={`Move ${item.question} up`}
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
                                aria-label={`Move ${item.question} down`}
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
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Preview ${item.question}`}
                            onClick={() => setPreviewFaqId(item.id)}
                            className="cursor-pointer text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>
                          <FaqActionsMenu
                            faq={item}
                            canUpdate={canUpdate}
                            canPublish={canPublish}
                            canDelete={canDelete}
                            onEdit={(selected) =>
                              setFormState({
                                open: true,
                                mode: "edit",
                                faqId: selected.id,
                              })
                            }
                            onPreview={(selected) =>
                              setPreviewFaqId(selected.id)
                            }
                            onTogglePublish={(selected, nextStatus) =>
                              setPublishTarget({ faq: selected, nextStatus })
                            }
                            onDelete={setDeletingFaq}
                          />
                        </div>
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
                    <button
                      type="button"
                      onClick={() =>
                        setFormState({
                          open: true,
                          mode: "edit",
                          faqId: item.id,
                        })
                      }
                      className="min-w-0 flex-1 cursor-pointer text-left text-sm font-semibold text-foreground hover:text-brand hover:underline"
                    >
                      {item.question}
                    </button>

                    <FaqActionsMenu
                      faq={item}
                      canUpdate={canUpdate}
                      canPublish={canPublish}
                      canDelete={canDelete}
                      onEdit={(selected) =>
                        setFormState({
                          open: true,
                          mode: "edit",
                          faqId: selected.id,
                        })
                      }
                      onPreview={(selected) => setPreviewFaqId(selected.id)}
                      onTogglePublish={(selected, nextStatus) =>
                        setPublishTarget({ faq: selected, nextStatus })
                      }
                      onDelete={setDeletingFaq}
                    />
                  </div>

                  {item.excerpt ? (
                    <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {item.excerpt}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      label={FAQ_STATUS_LABELS[item.status]}
                      tone={item.status === "published" ? "success" : "warning"}
                    />
                    {item.category ? (
                      <Badge variant="muted" className="gap-1">
                        <Tag className="size-3" aria-hidden="true" />
                        {item.category}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-muted-foreground"
                      >
                        Uncategorized
                      </Badge>
                    )}
                    <Badge variant="outline" className="tabular-nums text-xs">
                      Order #{item.sortOrder}
                    </Badge>
                    <Badge variant="muted" className="tabular-nums text-xs">
                      {item.characterCount} chars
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
              itemLabelSingular="FAQ"
              itemLabelPlural="FAQs"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      <FaqFormModal
        open={formState.open}
        mode={formState.mode}
        faqId={formState.faqId}
        existingCategories={availableCategories}
        canUpdate={canUpdate}
        canPublish={canPublish}
        onClose={() =>
          setFormState({ open: false, mode: "create", faqId: null })
        }
      />

      <FaqPreviewModal
        open={previewFaqId !== null}
        faqId={previewFaqId}
        canUpdate={canUpdate}
        onEdit={(id) =>
          setFormState({ open: true, mode: "edit", faqId: id })
        }
        onClose={() => setPreviewFaqId(null)}
      />

      <TogglePublishFaqDialog
        target={publishTarget}
        onClose={() => setPublishTarget(null)}
      />

      <DeleteFaqDialog
        faq={deletingFaq}
        onClose={() => setDeletingFaq(null)}
      />
    </div>
  );
}
