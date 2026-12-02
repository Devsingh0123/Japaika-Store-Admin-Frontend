"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleHelp,
  FilePenLine,
  Loader2,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorState } from "@/components/common/error-state";
import { FormField } from "@/components/common/form-field";
import { RichTextEditor } from "@/components/common/rich-text-editor";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateFaqMutation,
  useFaqDetailQuery,
  useUpdateFaqMutation,
  useUpdateFaqStatusMutation,
} from "@/hooks/use-faqs";
import { ApiError } from "@/lib/api/error";
import { formatDateTime } from "@/lib/format";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import {
  FAQ_STATUS_LABELS,
  MAX_FAQ_ANSWER_LENGTH,
  MAX_FAQ_CATEGORY_LENGTH,
  MAX_FAQ_QUESTION_LENGTH,
  MIN_PUBLISHED_FAQ_ANSWER_LENGTH,
  RECOMMENDED_MAX_FAQ_JSON_BYTES,
  buildCreateFaqPayload,
  buildUpdateFaqPayload,
  faqFormSchema,
  getFaqFormDefaults,
  type FaqFormValues,
} from "@/lib/faqs/schemas";
import { extractPlainTextFromHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import type { FaqDetail, FaqStatus } from "@/types/faq";

interface FaqFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  faqId: string | null;
  existingCategories: string[];
  canUpdate: boolean;
  canPublish: boolean;
  onClose: () => void;
}

function FaqFormContent({
  mode,
  initialFaq,
  existingCategories,
  canUpdate,
  canPublish,
  onClose,
}: {
  mode: "create" | "edit";
  initialFaq: FaqDetail | null;
  existingCategories: string[];
  canUpdate: boolean;
  canPublish: boolean;
  onClose: () => void;
}) {
  const isEditing = mode === "edit" && initialFaq !== null;
  const isFormReadOnly = isEditing && !canUpdate;
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useCreateFaqMutation();
  const updateMutation = useUpdateFaqMutation();
  const statusMutation = useUpdateFaqStatusMutation();

  const {
    register,
    control,
    setValue,
    setError,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<FaqFormValues>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: getFaqFormDefaults(initialFaq),
  });

  const watchedCategory = useWatch({ control, name: "category" }) ?? "";
  const watchedQuestion = useWatch({ control, name: "question" }) ?? "";
  const watchedAnswer = useWatch({ control, name: "answer" }) ?? "";
  const watchedStatus = useWatch({ control, name: "status" }) ?? "draft";
  const watchedSortOrder = useWatch({ control, name: "sortOrder" }) ?? "0";

  const isBusy =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending ||
    statusMutation.isPending;

  const hasValidQuestion = watchedQuestion.trim().length > 0;
  const readableLength = extractPlainTextFromHtml(watchedAnswer).length;
  const isPublishReady =
    hasValidQuestion && readableLength >= MIN_PUBLISHED_FAQ_ANSWER_LENGTH;

  const pendingUpdatePayload = initialFaq
    ? buildUpdateFaqPayload(
        {
          category: watchedCategory,
          question: watchedQuestion,
          answer: watchedAnswer,
          status: watchedStatus,
          sortOrder: watchedSortOrder,
        },
        initialFaq
      )
    : null;

  const handleApiError = (error: unknown) => {
    if (error instanceof ApiError) {
      if (error.code === "PUBLISH_VALIDATION_FAILED") {
        setError("answer", {
          type: "server",
          message: error.message,
        });
        setFormError(error.message);
        return;
      }
      const mapped = applyApiValidationErrors(error, setError);
      if (!mapped) {
        setFormError(error.message);
      }
      return;
    }
    setFormError("Unable to save FAQ right now. Please try again.");
  };

  const handleSubmit = async (targetStatus?: FaqStatus) => {
    setFormError(null);

    if (targetStatus) {
      setValue("status", targetStatus, { shouldDirty: true });
    }

    const isValid = await trigger();
    if (!isValid) {
      return;
    }

    const currentValues = getValues();
    const resolvedValues: FaqFormValues = targetStatus
      ? { ...currentValues, status: targetStatus }
      : currentValues;

    try {
      if (!isEditing) {
        await createMutation.mutateAsync(buildCreateFaqPayload(resolvedValues));
        onClose();
        return;
      }

      if (!canUpdate && canPublish && targetStatus) {
        await statusMutation.mutateAsync({
          id: initialFaq.id,
          status: targetStatus,
        });
        onClose();
        return;
      }

      const payload = buildUpdateFaqPayload(resolvedValues, initialFaq);
      if (!payload) {
        onClose();
        return;
      }

      await updateMutation.mutateAsync({
        id: initialFaq.id,
        input: payload,
      });
      onClose();
    } catch (error: unknown) {
      handleApiError(error);
    }
  };

  return (
    <>
      <div className="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-5">
        {isEditing ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={FAQ_STATUS_LABELS[initialFaq.status]}
                tone={initialFaq.status === "published" ? "success" : "warning"}
              />
              {isFormReadOnly ? (
                <Badge
                  variant="outline"
                  className="gap-1 text-muted-foreground"
                >
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  Read-only fields
                </Badge>
              ) : null}
            </div>
            <span className="tabular-nums text-muted-foreground">
              {initialFaq.publishedAt
                ? `Published ${formatDateTime(initialFaq.publishedAt)}`
                : initialFaq.updatedAt
                  ? `Updated ${formatDateTime(initialFaq.updatedAt)}`
                  : "Draft FAQ"}
            </span>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-muted px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        ) : null}

        <FormField
          htmlFor="faq-question"
          label="Question"
          required
          error={errors.question?.message}
          hint={`${watchedQuestion.trim().length} / ${MAX_FAQ_QUESTION_LENGTH} characters`}
        >
          <Textarea
            id="faq-question"
            rows={2}
            placeholder="e.g., How can I verify the authenticity of my Rudraksha?"
            disabled={isBusy || isFormReadOnly}
            aria-invalid={Boolean(errors.question)}
            {...register("question")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <FormField
            htmlFor="faq-category"
            label="Category (optional)"
            error={errors.category?.message}
            hint={`Leave blank for uncategorized (${watchedCategory.trim().length}/${MAX_FAQ_CATEGORY_LENGTH}).`}
          >
            <div className="relative">
              <Input
                id="faq-category"
                type="text"
                placeholder="e.g., Shipping & Delivery"
                disabled={isBusy || isFormReadOnly}
                aria-invalid={Boolean(errors.category)}
                className={watchedCategory && !isFormReadOnly ? "pr-8" : ""}
                {...register("category")}
              />
              {watchedCategory && !isFormReadOnly ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    setValue("category", "", {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  aria-label="Clear category"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </FormField>

          <FormField
            htmlFor="faq-sort-order"
            label="Sort order"
            error={errors.sortOrder?.message}
            hint="Lower appears first."
          >
            <Input
              id="faq-sort-order"
              type="number"
              min={-10000}
              max={100000}
              disabled={isBusy || isFormReadOnly}
              aria-invalid={Boolean(errors.sortOrder)}
              className="tabular-nums"
              {...register("sortOrder")}
            />
          </FormField>
        </div>

        {existingCategories.length > 0 && !isFormReadOnly ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[0.7rem] font-medium text-muted-foreground">
              Existing topics:
            </span>
            {existingCategories.map((cat) => {
              const isSelected =
                watchedCategory.trim().toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    setValue("category", isSelected ? "" : cat, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  className={cn(
                    "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-brand/50 bg-brand-muted font-medium text-foreground"
                      : "border-border bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label className="text-xs font-medium text-foreground">
              Answer <span className="text-destructive">*</span>
            </label>
            <span className="text-[0.7rem] text-muted-foreground">
              Rich-text formatting (links, lists, tables, bold, callouts)
            </span>
          </div>

          <Controller
            control={control}
            name="answer"
            render={({ field }) => (
              <RichTextEditor
                value={field.value}
                onChange={field.onChange}
                disabled={isBusy || isFormReadOnly}
                placeholder="Write a clear, helpful customer answer..."
                ariaLabel="FAQ answer editor"
                minHeightClassName="min-h-[220px]"
                minCharsToPublish={MIN_PUBLISHED_FAQ_ANSWER_LENGTH}
                maxContentLength={MAX_FAQ_ANSWER_LENGTH}
                recommendedMaxJsonBytes={RECOMMENDED_MAX_FAQ_JSON_BYTES}
                hasError={Boolean(errors.answer)}
                describedBy={errors.answer ? "faq-answer-error" : undefined}
              />
            )}
          />

          {errors.answer?.message ? (
            <p
              id="faq-answer-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.answer.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 px-3.5 py-2.5 text-xs">
          <p className="font-semibold text-foreground">Publish readiness</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2
                className={
                  hasValidQuestion
                    ? "size-3.5 text-success"
                    : "size-3.5 text-muted-foreground/50"
                }
                aria-hidden="true"
              />
              Question entered
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2
                className={
                  readableLength >= MIN_PUBLISHED_FAQ_ANSWER_LENGTH
                    ? "size-3.5 text-success"
                    : "size-3.5 text-muted-foreground/50"
                }
                aria-hidden="true"
              />
              At least {MIN_PUBLISHED_FAQ_ANSWER_LENGTH} readable answer chars (
              {readableLength})
            </span>
          </div>
        </div>
      </div>

      <DialogFooter className="shrink-0 flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={onClose}
          className="cursor-pointer"
        >
          {isFormReadOnly && !canPublish ? "Close" : "Cancel"}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => handleSubmit("draft")}
                className="cursor-pointer"
              >
                {isBusy && watchedStatus === "draft" ? (
                  <Loader2
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Save as draft
              </Button>

              {canPublish ? (
                <Button
                  type="button"
                  disabled={isBusy || !isPublishReady}
                  onClick={() => handleSubmit("published")}
                  className="cursor-pointer"
                >
                  {isBusy && watchedStatus === "published" ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  )}
                  Publish FAQ
                </Button>
              ) : null}
            </>
          ) : (
            <>
              {canUpdate ? (
                <Button
                  type="button"
                  variant={canPublish ? "outline" : "default"}
                  disabled={isBusy || pendingUpdatePayload === null}
                  onClick={() => handleSubmit()}
                  className="cursor-pointer"
                >
                  {updateMutation.isPending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  Save changes
                </Button>
              ) : null}

              {canPublish ? (
                initialFaq.status === "draft" ? (
                  <Button
                    type="button"
                    disabled={isBusy || !isPublishReady}
                    onClick={() => handleSubmit("published")}
                    className="cursor-pointer"
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Publish live
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => handleSubmit("draft")}
                    className="cursor-pointer"
                  >
                    <FilePenLine
                      className="size-4 text-warning"
                      aria-hidden="true"
                    />
                    Move to draft
                  </Button>
                )
              ) : null}
            </>
          )}
        </div>
      </DialogFooter>
    </>
  );
}

export function FaqFormModal({
  open,
  mode,
  faqId,
  existingCategories,
  canUpdate,
  canPublish,
  onClose,
}: FaqFormModalProps) {
  const isEditing = mode === "edit";
  const detailQuery = useFaqDetailQuery(
    faqId ?? "",
    open && isEditing && Boolean(faqId)
  );
  const initialFaq = isEditing ? (detailQuery.data ?? null) : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-3xl">
        <DialogHeader className="shrink-0">
          <div className="min-w-0 space-y-1 pr-2">
            <DialogTitle className="flex items-center gap-2">
              <CircleHelp className="size-4 text-brand" aria-hidden="true" />
              {!isEditing
                ? "Create FAQ"
                : canUpdate
                  ? "Edit FAQ"
                  : "FAQ details"}
            </DialogTitle>
            <DialogDescription>
              {!isEditing
                ? "Add a customer question, optional category, and formatted rich-text answer."
                : canUpdate
                  ? "Update question, topic category, display order, or formatted answer."
                  : "Inspect this FAQ entry and its formatted answer."}
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close modal"
                className="cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            }
          />
        </DialogHeader>

        {isEditing && detailQuery.isLoading ? (
          <div className="space-y-4 px-6 py-6">
            <Skeleton className="h-14 w-full rounded-lg" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <Skeleton className="h-60 w-full rounded-xl" />
          </div>
        ) : isEditing && detailQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load FAQ details"
              message={
                detailQuery.error instanceof ApiError
                  ? detailQuery.error.message
                  : "Something went wrong while fetching this FAQ."
              }
              onRetry={() => detailQuery.refetch()}
            />
          </div>
        ) : (
          <FaqFormContent
            key={`faq-form-${mode}-${initialFaq?.id ?? "new"}-${initialFaq?.updatedAt ?? ""}`}
            mode={mode}
            initialFaq={initialFaq}
            existingCategories={existingCategories}
            canUpdate={canUpdate}
            canPublish={canPublish}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
