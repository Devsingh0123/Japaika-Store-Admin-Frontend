"use client";

import { Calendar, Eye, Pencil, Tag, X } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { StatusBadge } from "@/components/common/status-badge";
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
import { useFaqDetailQuery } from "@/hooks/use-faqs";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import { FAQ_STATUS_LABELS } from "@/lib/faqs/schemas";
import { sanitizeRichTextPreviewHtml } from "@/lib/rich-text";
import "@/components/common/rich-text-prose.css";

interface FaqPreviewModalProps {
  open: boolean;
  faqId: string | null;
  canUpdate?: boolean;
  onEdit?: (faqId: string) => void;
  onClose: () => void;
}

export function FaqPreviewModal({
  open,
  faqId,
  canUpdate = false,
  onEdit,
  onClose,
}: FaqPreviewModalProps) {
  const detailQuery = useFaqDetailQuery(faqId ?? "", open && Boolean(faqId));
  const faq = detailQuery.data ?? null;
  const sanitizedAnswer = faq ? sanitizeRichTextPreviewHtml(faq.answer) : "";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-2xl">
        <DialogHeader className="shrink-0">
          <div className="min-w-0 space-y-1 pr-2">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="size-4 text-brand" aria-hidden="true" />
              FAQ storefront preview
            </DialogTitle>
            <DialogDescription>
              Sanitized accordion Q&amp;A preview matching storefront styling.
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

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          ) : detailQuery.isError ? (
            <ErrorState
              title="Unable to load FAQ preview"
              message={
                detailQuery.error instanceof ApiError
                  ? detailQuery.error.message
                  : "Something went wrong while fetching this FAQ."
              }
              onRetry={() => detailQuery.refetch()}
            />
          ) : faq ? (
            <div className="rounded-xl border border-border bg-background p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-4">
                <StatusBadge
                  label={FAQ_STATUS_LABELS[faq.status]}
                  tone={faq.status === "published" ? "success" : "warning"}
                />
                {faq.category ? (
                  <Badge variant="muted" className="gap-1">
                    <Tag className="size-3" aria-hidden="true" />
                    {faq.category}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    Uncategorized
                  </Badge>
                )}
                <Badge variant="outline" className="tabular-nums text-xs">
                  Order #{faq.sortOrder}
                </Badge>
              </div>

              <h2 className="text-lg font-semibold leading-snug tracking-tight text-foreground">
                {faq.question}
              </h2>

              <div className="mt-4">
                {sanitizedAnswer ? (
                  <div
                    className="rich-prose"
                    dangerouslySetInnerHTML={{ __html: sanitizedAnswer }}
                  />
                ) : (
                  <p className="text-sm italic text-muted-foreground">
                    No answer content has been written yet.
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 tabular-nums">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  {faq.publishedAt
                    ? `Published ${formatDateTime(faq.publishedAt)}`
                    : faq.updatedAt
                      ? `Updated ${formatDateTime(faq.updatedAt)}`
                      : "Draft"}
                </span>
                {faq.updatedByAdmin ? (
                  <span>
                    by{" "}
                    {faq.updatedByAdmin.fullName || faq.updatedByAdmin.email}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="shrink-0">
          {canUpdate && faq && onEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(faq.id);
              }}
              className="cursor-pointer gap-1.5"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit FAQ
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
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
