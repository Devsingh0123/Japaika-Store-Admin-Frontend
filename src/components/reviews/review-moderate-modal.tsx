"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { StarRatingDisplay } from "@/components/reviews/review-badges";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useModerateReviewMutation } from "@/hooks/use-reviews";
import { ApiError } from "@/lib/api/error";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import {
  MAX_MODERATION_NOTE_LENGTH,
  moderateReviewSchema,
  type ModerateReviewFormValues,
} from "@/lib/reviews/schemas";
import type { AdminReview, ReviewStatus } from "@/types/review";

interface ReviewModerateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: AdminReview | null;
  initialStatus?: ReviewStatus;
}

function ReviewModerateFormBody({
  review,
  initialStatus,
  onClose,
}: {
  review: AdminReview;
  initialStatus: ReviewStatus;
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const moderateMutation = useModerateReviewMutation();

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ModerateReviewFormValues>({
    resolver: zodResolver(moderateReviewSchema),
    defaultValues: {
      status: initialStatus,
      moderationNote: review.moderationNote ?? "",
    },
  });

  const watchedNote = useWatch({ control, name: "moderationNote" }) ?? "";
  const isBusy = isSubmitting || moderateMutation.isPending;

  const onSubmit = async (values: ModerateReviewFormValues) => {
    setFormError(null);
    try {
      await moderateMutation.mutateAsync({
        id: review.id,
        input: {
          status: values.status,
          moderationNote: values.moderationNote.trim() || null,
        },
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to update moderation status right now.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
    >
      <DialogHeader className="shrink-0">
        <div className="min-w-0 space-y-1">
          <DialogTitle>Moderate review</DialogTitle>
          <DialogDescription>
            Update storefront visibility for {review.reviewerName}’s review on{" "}
            {review.product?.name ?? "product"}.
          </DialogDescription>
        </div>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close moderation dialog"
              className="cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="space-y-1.5 rounded-lg border border-border bg-muted/25 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              {review.reviewerName}
            </span>
            <StarRatingDisplay rating={review.rating} size="xs" showValue />
          </div>
          {review.title ? (
            <p className="text-xs font-medium text-foreground">
              {review.title}
            </p>
          ) : null}
          <p className="line-clamp-3 text-xs text-muted-foreground">
            {review.comment}
          </p>
        </div>

        <FormField
          label="Moderation status"
          htmlFor="moderate-review-status"
          required
          error={errors.status?.message}
        >
          <Select
            id="moderate-review-status"
            disabled={isBusy}
            {...register("status")}
          >
            <option value="approved">Approved (visible on storefront)</option>
            <option value="rejected">Rejected (hidden from storefront)</option>
            <option value="pending">Pending (awaiting review)</option>
          </Select>
        </FormField>

        <FormField
          label="Internal moderation note"
          htmlFor="moderate-review-note"
          hint={`Optional internal note (${watchedNote.length}/${MAX_MODERATION_NOTE_LENGTH} chars). Never shown on storefront.`}
          error={errors.moderationNote?.message}
        >
          <Textarea
            id="moderate-review-note"
            rows={3}
            maxLength={MAX_MODERATION_NOTE_LENGTH}
            disabled={isBusy}
            placeholder="Reason for approval, rejection, or follow-up..."
            {...register("moderationNote")}
          />
        </FormField>
      </div>

      <DialogFooter className="shrink-0">
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              className="cursor-pointer"
            >
              Cancel
            </Button>
          }
        />
        <Button type="submit" disabled={isBusy} className="cursor-pointer">
          {isBusy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          Save moderation
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ReviewModerateModal({
  open,
  onOpenChange,
  review,
  initialStatus = "approved",
}: ReviewModerateModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="modal"
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden p-0"
      >
        {open && review ? (
          <ReviewModerateFormBody
            key={`${review.id}-${initialStatus}`}
            review={review}
            initialStatus={initialStatus}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
