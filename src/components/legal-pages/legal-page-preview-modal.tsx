"use client";

import Link from "next/link";
import { Calendar, Eye, Globe, Pencil, X } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { LegalPageStatusBadge } from "@/components/legal-pages/legal-page-badges";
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
import { useLegalPageDetailQuery } from "@/hooks/use-legal-pages";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import { sanitizeLegalPreviewHtml } from "@/lib/legal-pages/sanitize";
import type { LegalPageStatus } from "@/types/legal-page";
import "@/components/common/rich-text-prose.css";

export interface LegalPageDraftPreview {
  id?: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  status: LegalPageStatus;
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
}

interface LegalPagePreviewModalProps {
  open: boolean;
  pageId?: string | null;
  draftPreview?: LegalPageDraftPreview | null;
  canUpdate?: boolean;
  onClose: () => void;
}

export function LegalPagePreviewModal({
  open,
  pageId,
  draftPreview,
  canUpdate = false,
  onClose,
}: LegalPagePreviewModalProps) {
  const shouldFetchById = open && Boolean(pageId) && !draftPreview;
  const detailQuery = useLegalPageDetailQuery(pageId ?? "", shouldFetchById);

  const previewData: LegalPageDraftPreview | null =
    draftPreview ?? detailQuery.data ?? null;

  const sanitizedHtml = previewData
    ? sanitizeLegalPreviewHtml(previewData.content)
    : "";

  const displaySlug = previewData?.slug?.trim() || "page-slug";
  const displaySeoTitle =
    previewData?.seoTitle?.trim() ||
    previewData?.title?.trim() ||
    "Untitled Legal Page";
  const displaySeoDesc =
    previewData?.seoDescription?.trim() ||
    previewData?.summary?.trim() ||
    "Storefront legal & policy page on Japaika.";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-4xl">
        <DialogHeader className="shrink-0">
          <div className="min-w-0 space-y-1 pr-2">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="size-4 text-brand" aria-hidden="true" />
              Storefront legal page preview
            </DialogTitle>
            <DialogDescription>
              Sanitized preview matching the HTML structure published to the
              Japaika storefront.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close preview modal"
                className="cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            }
          />
        </DialogHeader>

        <div className="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-5">
          {shouldFetchById && detailQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-4 w-96" />
              <Skeleton className="h-56 w-full rounded-xl" />
            </div>
          ) : shouldFetchById && detailQuery.isError ? (
            <ErrorState
              title="Unable to load legal page preview"
              message={
                detailQuery.error instanceof ApiError
                  ? detailQuery.error.message
                  : "Something went wrong while fetching page content."
              }
              onRetry={() => detailQuery.refetch()}
            />
          ) : previewData ? (
            <>
              {/* Document Canvas */}
              <div className="rounded-xl border border-border bg-background p-6 sm:p-8">
                <div className="mb-6 space-y-3 border-b border-border pb-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <LegalPageStatusBadge status={previewData.status} />
                    <span className="font-mono text-xs text-muted-foreground">
                      /legal/{displaySlug}
                    </span>
                  </div>

                  <h2 className="text-2xl font-bold tracking-tight text-foreground">
                    {previewData.title.trim() || "Untitled Legal Page"}
                  </h2>

                  {previewData.summary ? (
                    <p className="text-sm leading-6 text-muted-foreground">
                      {previewData.summary}
                    </p>
                  ) : null}

                  <p className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {previewData.publishedAt
                      ? `Last published ${formatDateTime(previewData.publishedAt)}`
                      : previewData.updatedAt
                        ? `Last updated ${formatDateTime(previewData.updatedAt)}`
                        : "Draft preview"}
                  </p>
                </div>

                {sanitizedHtml ? (
                  <div
                    className="rich-prose"
                    dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                  />
                ) : (
                  <p className="text-sm italic text-muted-foreground">
                    No document content added yet.
                  </p>
                )}
              </div>

              {/* Search Engine Snippet Preview */}
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Globe className="size-3.5" aria-hidden="true" />
                  Search engine snippet preview
                </p>
                <div className="space-y-1">
                  <p className="truncate text-sm font-semibold text-info">
                    {displaySeoTitle} | Japaika
                  </p>
                  <p className="truncate font-mono text-xs text-success">
                    https://japaika.com/legal/{displaySlug}
                  </p>
                  <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                    {displaySeoDesc}
                  </p>
                </div>
              </div>
            </>
          ) : null}
        </div>

        <DialogFooter className="shrink-0">
          {pageId && canUpdate && !draftPreview ? (
            <Link
              href={`/legal-pages/${pageId}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Open in editor
            </Link>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="cursor-pointer"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
