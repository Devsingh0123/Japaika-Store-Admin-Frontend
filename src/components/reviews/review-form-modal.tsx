"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { UploadGuidelines } from "@/components/common/upload-guidelines";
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
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useProductsQuery } from "@/hooks/use-products";
import {
  useCreateReviewMutation,
  useUpdateReviewMutation,
} from "@/hooks/use-reviews";
import { ApiError } from "@/lib/api/error";
import { formatFileSize } from "@/lib/format";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import { ALLOWED_IMAGE_MIME_TYPES, UPLOAD_SPECS } from "@/lib/media/upload-specs";
import {
  createReviewFormSchema,
  MAX_MODERATION_NOTE_LENGTH,
  MAX_REVIEW_ALT_TEXT_LENGTH,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_IMAGES,
  MAX_REVIEW_TITLE_LENGTH,
  MAX_REVIEWER_LOCATION_LENGTH,
  MAX_REVIEWER_NAME_LENGTH,
  sanitizeRetainedImagesForPayload,
  validateReviewImageFile,
  type ReviewFormValues,
} from "@/lib/reviews/schemas";
import { cn } from "@/lib/utils";
import type { AdminReview, ReviewImage } from "@/types/review";

interface QueuedReviewFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface ReviewFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: AdminReview | null;
  canModerate: boolean;
  defaultProductId?: string;
}

function ReviewFormBody({
  review,
  canModerate,
  defaultProductId,
  onClose,
}: {
  review: AdminReview | null;
  canModerate: boolean;
  defaultProductId?: string;
  onClose: () => void;
}) {
  const isEdit = Boolean(review);
  const schema = useMemo(
    () => createReviewFormSchema(canModerate),
    [canModerate]
  );

  const createMutation = useCreateReviewMutation();
  const updateMutation = useUpdateReviewMutation();

  const [formError, setFormError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [productSearchInput, setProductSearchInput] = useState("");
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("");
  const [retainedImages, setRetainedImages] = useState<ReviewImage[]>(
    () => review?.images ?? []
  );
  const [queuedFiles, setQueuedFiles] = useState<QueuedReviewFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queuedUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedProductSearch(productSearchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [productSearchInput]);

  useEffect(() => {
    return () => {
      for (const url of queuedUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      queuedUrlsRef.current = [];
    };
  }, []);

  const productsQuery = useProductsQuery(
    {
      page: 1,
      limit: 50,
      search: debouncedProductSearch || undefined,
      sortBy: "name",
      sortOrder: "asc",
    },
    true
  );

  const productOptions = useMemo(() => {
    const fetched = productsQuery.data?.items ?? [];
    if (
      review?.product &&
      !fetched.some((item) => item.id === review.product?.id)
    ) {
      return [
        {
          id: review.product.id,
          name: review.product.name,
          slug: review.product.slug,
        },
        ...fetched,
      ];
    }
    return fetched;
  }, [productsQuery.data, review]);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      productId: review?.productId ?? defaultProductId ?? "",
      reviewerName: review?.reviewerName ?? "",
      reviewerLocation: review?.reviewerLocation ?? "",
      rating: review?.rating ?? 5,
      title: review?.title ?? "",
      comment: review?.comment ?? "",
      isVerifiedPurchase: review?.isVerifiedPurchase ?? false,
      status: review?.status ?? "pending",
      moderationNote: review?.moderationNote ?? "",
    },
  });

  const watchedComment = useWatch({ control, name: "comment" }) ?? "";
  const watchedNote = useWatch({ control, name: "moderationNote" }) ?? "";
  const isBusy =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  const totalImagesCount = retainedImages.length + queuedFiles.length;
  const remainingSlots = Math.max(0, MAX_REVIEW_IMAGES - totalImagesCount);

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setImageError(null);

    if (files.length > remainingSlots) {
      setImageError(
        `You can attach up to ${MAX_REVIEW_IMAGES} photos total (${remainingSlots} slot${
          remainingSlots === 1 ? "" : "s"
        } remaining).`
      );
      return;
    }

    const nextQueued: QueuedReviewFile[] = [];
    for (const file of files) {
      const error = validateReviewImageFile(file);
      if (error) {
        setImageError(error);
        for (const item of nextQueued) {
          URL.revokeObjectURL(item.previewUrl);
        }
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      queuedUrlsRef.current.push(previewUrl);
      nextQueued.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl,
      });
    }

    setQueuedFiles((prev) => [...prev, ...nextQueued]);
  };

  const handleRemoveRetained = (index: number) => {
    setRetainedImages((prev) => prev.filter((_, idx) => idx !== index));
    setImageError(null);
  };

  const handleRetainedAltChange = (index: number, altText: string) => {
    setRetainedImages((prev) =>
      prev.map((img, idx) => (idx === index ? { ...img, altText } : img))
    );
  };

  const handleRemoveQueued = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        queuedUrlsRef.current = queuedUrlsRef.current.filter(
          (url) => url !== target.previewUrl
        );
      }
      return prev.filter((item) => item.id !== id);
    });
    setImageError(null);
  };

  const onSubmit = async (values: ReviewFormValues) => {
    setFormError(null);

    const imageFiles = queuedFiles.map((item) => item.file);
    const cleanedRetained = sanitizeRetainedImagesForPayload(retainedImages);

    try {
      if (isEdit && review) {
        await updateMutation.mutateAsync({
          id: review.id,
          input: {
            payload: {
              productId: values.productId,
              reviewerName: values.reviewerName.trim(),
              reviewerLocation: values.reviewerLocation.trim() || null,
              rating: values.rating,
              title: values.title.trim() || null,
              comment: values.comment.trim(),
              images: cleanedRetained.length > 0 ? cleanedRetained : null,
              isVerifiedPurchase: values.isVerifiedPurchase,
              ...(canModerate || values.status !== review.status
                ? { status: values.status }
                : {}),
              moderationNote: values.moderationNote.trim() || null,
            },
            imageFiles,
          },
        });
      } else {
        await createMutation.mutateAsync({
          payload: {
            productId: values.productId,
            reviewerName: values.reviewerName.trim(),
            reviewerLocation: values.reviewerLocation.trim() || null,
            rating: values.rating,
            title: values.title.trim() || null,
            comment: values.comment.trim(),
            isVerifiedPurchase: values.isVerifiedPurchase,
            status: values.status,
            moderationNote: values.moderationNote.trim() || null,
          },
          imageFiles,
        });
      }

      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to save review right now. Please try again.");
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
          <DialogTitle>
            {isEdit ? "Edit admin review" : "Add customer review"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this admin-added review, its moderation status, or attached customer photos."
              : "Publish genuine off-platform customer feedback (shared across all markets)."}
          </DialogDescription>
        </div>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close review form"
              className="cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        {/* Product Selection with quick search */}
        <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Reviewed product <span className="text-destructive">*</span>
            </span>
            <Input
              type="search"
              value={productSearchInput}
              onChange={(e) => setProductSearchInput(e.target.value)}
              placeholder="Filter products..."
              aria-label="Filter product options"
              className="h-7 w-full text-xs sm:w-48"
            />
          </div>
          <FormField
            label="Product"
            htmlFor="review-product-id"
            error={errors.productId?.message}
          >
            <Select
              id="review-product-id"
              disabled={isBusy}
              aria-invalid={Boolean(errors.productId)}
              {...register("productId")}
            >
              <option value="">
                {productsQuery.isLoading
                  ? "Loading products..."
                  : "Select a product"}
              </option>
              {productOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.slug})
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        {/* Accessible 1-5 Star Rating Picker */}
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <FormField
              label="Star rating"
              htmlFor="review-rating-group"
              required
              error={errors.rating?.message}
            >
              <div
                id="review-rating-group"
                role="radiogroup"
                aria-label="Star rating"
                className="flex flex-wrap items-center gap-1.5"
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const selected = field.value === starValue;
                  const active = starValue <= field.value;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}`}
                      disabled={isBusy}
                      onClick={() => field.onChange(starValue)}
                      className={cn(
                        "inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "border-brand bg-brand-muted/70 text-foreground"
                          : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                      )}
                    >
                      <Star
                        className={cn(
                          "size-3.5",
                          active
                            ? "fill-brand text-brand"
                            : "text-border-strong"
                        )}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">{starValue}</span>
                    </button>
                  );
                })}
              </div>
            </FormField>
          )}
        />

        {/* Reviewer Identity */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Reviewer name"
            htmlFor="review-reviewer-name"
            required
            error={errors.reviewerName?.message}
          >
            <Input
              id="review-reviewer-name"
              disabled={isBusy}
              maxLength={MAX_REVIEWER_NAME_LENGTH}
              placeholder="e.g. Ananya Deshmukh"
              aria-invalid={Boolean(errors.reviewerName)}
              {...register("reviewerName")}
            />
          </FormField>

          <FormField
            label="Reviewer location"
            htmlFor="review-reviewer-location"
            hint="Optional city & country label."
            error={errors.reviewerLocation?.message}
          >
            <Input
              id="review-reviewer-location"
              disabled={isBusy}
              maxLength={MAX_REVIEWER_LOCATION_LENGTH}
              placeholder="e.g. Bengaluru, IN"
              aria-invalid={Boolean(errors.reviewerLocation)}
              {...register("reviewerLocation")}
            />
          </FormField>
        </div>

        <FormField
          label="Review headline"
          htmlFor="review-title"
          hint={`Optional short title (max ${MAX_REVIEW_TITLE_LENGTH} chars).`}
          error={errors.title?.message}
        >
          <Input
            id="review-title"
            disabled={isBusy}
            maxLength={MAX_REVIEW_TITLE_LENGTH}
            placeholder="e.g. Authentic craftsmanship and calm energy"
            aria-invalid={Boolean(errors.title)}
            {...register("title")}
          />
        </FormField>

        <FormField
          label="Review comment"
          htmlFor="review-comment"
          required
          hint={`${watchedComment.trim().length}/${MAX_REVIEW_COMMENT_LENGTH} chars (minimum 10 characters).`}
          error={errors.comment?.message}
        >
          <Textarea
            id="review-comment"
            rows={4}
            disabled={isBusy}
            maxLength={MAX_REVIEW_COMMENT_LENGTH}
            placeholder="Write the genuine customer experience in detail..."
            aria-invalid={Boolean(errors.comment)}
            {...register("comment")}
          />
        </FormField>

        {/* Review Photos Gallery (max 5) */}
        <div className="space-y-3 rounded-xl border border-border bg-muted/15 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Customer photos ({totalImagesCount}/{MAX_REVIEW_IMAGES})
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                Optional photos uploaded alongside this review.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
              disabled={isBusy || remainingSlots === 0}
              onChange={handleFilesSelected}
              className="sr-only"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy || remainingSlots === 0}
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer"
            >
              <ImagePlus className="size-3.5" aria-hidden="true" />
              Add photos
            </Button>
          </div>

          <UploadGuidelines guidelines={UPLOAD_SPECS.reviewImage} />

          {imageError ? (
            <p role="alert" className="text-xs text-destructive">
              {imageError}
            </p>
          ) : null}

          {retainedImages.length > 0 || queuedFiles.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {retainedImages.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-2.5"
                >
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    <Image
                      src={img.url}
                      alt={img.altText || `Saved photo ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Input
                      value={img.altText ?? ""}
                      disabled={isBusy}
                      maxLength={MAX_REVIEW_ALT_TEXT_LENGTH}
                      onChange={(e) =>
                        handleRetainedAltChange(idx, e.target.value)
                      }
                      placeholder="Optional photo alt text"
                      aria-label={`Alt text for saved photo ${idx + 1}`}
                      className="h-7 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveRetained(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[0.7rem] font-medium text-destructive hover:underline"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {queuedFiles.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-lg border border-brand/35 bg-brand-muted/20 p-2.5"
                >
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    <Image
                      src={item.previewUrl}
                      alt={item.file.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-xs font-medium text-foreground">
                      {item.file.name}
                    </p>
                    <p className="text-[0.68rem] tabular-nums text-muted-foreground">
                      {formatFileSize(item.file.size)} · Pending upload
                    </p>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveQueued(item.id)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[0.7rem] font-medium text-destructive hover:underline"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Verification, Status & Moderation Note */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3.5 py-2.5">
            <div>
              <p className="text-xs font-medium text-foreground">
                Verified purchase badge
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                Mark if tied to a verified customer purchase.
              </p>
            </div>
            <Controller
              control={control}
              name="isVerifiedPurchase"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  disabled={isBusy}
                  onCheckedChange={field.onChange}
                  aria-label="Verified purchase badge"
                />
              )}
            />
          </div>

          <FormField
            label="Moderation status"
            htmlFor="review-status"
            hint={
              canModerate
                ? "Only approved reviews count toward storefront ratings."
                : "Requires reviews:moderate to approve or reject directly."
            }
            error={errors.status?.message}
          >
            <Select
              id="review-status"
              disabled={isBusy || !canModerate}
              aria-invalid={Boolean(errors.status)}
              {...register("status")}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </Select>
          </FormField>
        </div>

        <FormField
          label="Internal moderation note"
          htmlFor="review-moderation-note"
          hint={`Optional admin note (${watchedNote.length}/${MAX_MODERATION_NOTE_LENGTH} chars).`}
          error={errors.moderationNote?.message}
        >
          <Textarea
            id="review-moderation-note"
            rows={2}
            disabled={isBusy}
            maxLength={MAX_MODERATION_NOTE_LENGTH}
            placeholder="Internal context (never exposed publicly)..."
            aria-invalid={Boolean(errors.moderationNote)}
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
          {isEdit ? "Save changes" : "Add review"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ReviewFormModal({
  open,
  onOpenChange,
  review,
  canModerate,
  defaultProductId,
}: ReviewFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="modal"
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden p-0"
      >
        {open ? (
          <ReviewFormBody
            key={review?.id ?? `create-${defaultProductId ?? "all"}`}
            review={review}
            canModerate={canModerate}
            defaultProductId={defaultProductId}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
