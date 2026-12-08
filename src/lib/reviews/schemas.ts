import { z } from "zod";
import { validateImageFile } from "@/lib/media/upload-specs";
import {
  REVIEW_STATUSES,
  type ReviewImage,
  type ReviewSortBy,
  type ReviewSortOrder,
  type ReviewSource,
  type ReviewStatus,
} from "@/types/review";

export const MAX_REVIEW_IMAGES = 5;
export const MIN_REVIEW_COMMENT_LENGTH = 10;
export const MAX_REVIEW_COMMENT_LENGTH = 2000;
export const MAX_REVIEW_TITLE_LENGTH = 150;
export const MAX_REVIEWER_NAME_LENGTH = 120;
export const MAX_REVIEWER_LOCATION_LENGTH = 120;
export const MAX_MODERATION_NOTE_LENGTH = 500;
export const MAX_REVIEW_ALT_TEXT_LENGTH = 160;

export const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; tone: "warning" | "success" | "destructive" }
> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "destructive" },
};

export const REVIEW_SOURCE_LABELS: Record<ReviewSource, string> = {
  customer: "Customer",
  admin: "Admin-added",
};

export type ReviewSortPresetKey =
  | "newest"
  | "oldest"
  | "rating_desc"
  | "rating_asc"
  | "moderated_desc"
  | "updated_desc";

export const REVIEW_SORT_PRESETS: Record<
  ReviewSortPresetKey,
  { label: string; sortBy: ReviewSortBy; sortOrder: ReviewSortOrder }
> = {
  newest: { label: "Newest first", sortBy: "createdAt", sortOrder: "desc" },
  oldest: { label: "Oldest first", sortBy: "createdAt", sortOrder: "asc" },
  rating_desc: {
    label: "Highest rated",
    sortBy: "rating",
    sortOrder: "desc",
  },
  rating_asc: { label: "Lowest rated", sortBy: "rating", sortOrder: "asc" },
  moderated_desc: {
    label: "Recently moderated",
    sortBy: "moderatedAt",
    sortOrder: "desc",
  },
  updated_desc: {
    label: "Recently updated",
    sortBy: "updatedAt",
    sortOrder: "desc",
  },
};

export function validateReviewImageFile(file: File): string | null {
  return validateImageFile(file, `Image "${file.name}"`);
}

export function createReviewFormSchema(canModerate: boolean) {
  return z
    .object({
      productId: z.string().trim().min(1, "Select the reviewed product."),
      reviewerName: z
        .string()
        .trim()
        .min(2, "Reviewer name must be at least 2 characters.")
        .max(
          MAX_REVIEWER_NAME_LENGTH,
          `Reviewer name must not exceed ${MAX_REVIEWER_NAME_LENGTH} characters.`
        ),
      reviewerLocation: z
        .string()
        .trim()
        .max(
          MAX_REVIEWER_LOCATION_LENGTH,
          `Location must not exceed ${MAX_REVIEWER_LOCATION_LENGTH} characters.`
        ),
      rating: z
        .number()
        .int("Rating must be a whole star from 1 to 5.")
        .min(1, "Select a star rating between 1 and 5.")
        .max(5, "Select a star rating between 1 and 5."),
      title: z
        .string()
        .trim()
        .max(
          MAX_REVIEW_TITLE_LENGTH,
          `Title must not exceed ${MAX_REVIEW_TITLE_LENGTH} characters.`
        ),
      comment: z
        .string()
        .trim()
        .min(
          MIN_REVIEW_COMMENT_LENGTH,
          `Review comment must be at least ${MIN_REVIEW_COMMENT_LENGTH} characters.`
        )
        .max(
          MAX_REVIEW_COMMENT_LENGTH,
          `Review comment must not exceed ${MAX_REVIEW_COMMENT_LENGTH} characters.`
        ),
      isVerifiedPurchase: z.boolean(),
      status: z.enum(REVIEW_STATUSES),
      moderationNote: z
        .string()
        .trim()
        .max(
          MAX_MODERATION_NOTE_LENGTH,
          `Moderation note must not exceed ${MAX_MODERATION_NOTE_LENGTH} characters.`
        ),
    })
    .superRefine((values, ctx) => {
      if (!canModerate && values.status !== "pending") {
        ctx.addIssue({
          code: "custom",
          path: ["status"],
          message:
            "You need the reviews:moderate permission to save directly as approved or rejected.",
        });
      }
    });
}

export type ReviewFormValues = z.infer<
  ReturnType<typeof createReviewFormSchema>
>;

export const moderateReviewSchema = z.object({
  status: z.enum(REVIEW_STATUSES),
  moderationNote: z
    .string()
    .trim()
    .max(
      MAX_MODERATION_NOTE_LENGTH,
      `Moderation note must not exceed ${MAX_MODERATION_NOTE_LENGTH} characters.`
    ),
});

export type ModerateReviewFormValues = z.infer<typeof moderateReviewSchema>;

export function sanitizeRetainedImagesForPayload(
  images: ReviewImage[]
): ReviewImage[] {
  return images.map((img) => ({
    url: img.url,
    ...(img.publicId ? { publicId: img.publicId } : {}),
    altText: img.altText?.trim() ? img.altText.trim().slice(0, MAX_REVIEW_ALT_TEXT_LENGTH) : null,
  }));
}
