import type { PaginationMeta } from "@/types/api";

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_SOURCES = ["customer", "admin"] as const;
export type ReviewSource = (typeof REVIEW_SOURCES)[number];

export type ReviewSortBy =
  | "createdAt"
  | "updatedAt"
  | "rating"
  | "status"
  | "moderatedAt";

export type ReviewSortOrder = "asc" | "desc";

export interface ReviewAdminAttribution {
  id: string;
  fullName: string | null;
  email: string | null;
}

export interface ReviewProductSummary {
  id: string;
  name: string;
  slug: string;
  status: string;
}

export interface ReviewCustomerSummary {
  id: string;
  fullName: string | null;
  email: string | null;
}

export interface ReviewOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
}

export interface ReviewImage {
  url: string;
  publicId?: string | null;
  altText?: string | null;
}

export interface RatingDistribution {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
}

export interface ReviewRatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistribution;
}

export interface ReviewSummaryCounts {
  totalReviews: number;
  pendingReviews: number;
  approvedReviews: number;
  rejectedReviews: number;
  customerReviews: number;
  adminReviews: number;
  verifiedPurchaseReviews: number;
  withImagesReviews: number;
}

export interface ReviewSummaryStats {
  counts: ReviewSummaryCounts;
  ratingSummary: ReviewRatingSummary;
}

export interface ReviewSummaryData {
  summary: ReviewSummaryStats;
}

export interface AdminReview {
  id: string;
  productId: string;
  product: ReviewProductSummary | null;
  userId: string | null;
  customer: ReviewCustomerSummary | null;
  orderId: string | null;
  order: ReviewOrderSummary | null;
  source: ReviewSource;
  reviewerName: string;
  reviewerLocation: string | null;
  rating: number;
  title: string | null;
  comment: string;
  images: ReviewImage[];
  hasImages: boolean;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  moderationNote: string | null;
  moderatedAt: string | null;
  moderatedByAdmin: ReviewAdminAttribution | null;
  createdByAdmin: ReviewAdminAttribution | null;
  updatedByAdmin: ReviewAdminAttribution | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ReviewListQuery {
  page?: number;
  limit?: number;
  search?: string;
  productId?: string;
  userId?: string;
  orderId?: string;
  status?: ReviewStatus;
  source?: ReviewSource;
  rating?: number;
  verifiedOnly?: boolean;
  withImages?: boolean;
  sortBy?: ReviewSortBy;
  sortOrder?: ReviewSortOrder;
}

export interface ReviewListData {
  items: AdminReview[];
  pagination: PaginationMeta;
}

export interface ReviewItemData {
  review: AdminReview;
}

export interface CreateReviewPayload {
  productId: string;
  reviewerName: string;
  reviewerLocation?: string | null;
  rating: number;
  title?: string | null;
  comment: string;
  images?: ReviewImage[] | null;
  isVerifiedPurchase?: boolean;
  status?: ReviewStatus;
  moderationNote?: string | null;
}

export interface CreateReviewInput {
  payload: CreateReviewPayload;
  imageFiles?: File[];
}

export interface UpdateReviewPayload {
  productId?: string;
  reviewerName?: string;
  reviewerLocation?: string | null;
  rating?: number;
  title?: string | null;
  comment?: string;
  images?: ReviewImage[] | null;
  isVerifiedPurchase?: boolean;
  status?: ReviewStatus;
  moderationNote?: string | null;
}

export interface UpdateReviewInput {
  payload: UpdateReviewPayload;
  imageFiles?: File[];
}

export interface ModerateReviewInput {
  status: ReviewStatus;
  moderationNote?: string | null;
}

export interface DeleteReviewData {
  id: string;
  deleted: boolean;
}
