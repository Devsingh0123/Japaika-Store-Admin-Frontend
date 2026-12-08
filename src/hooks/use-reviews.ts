"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { PRODUCTS_QUERY_KEY } from "@/hooks/use-products";
import { ApiError } from "@/lib/api/error";
import {
  createReview,
  deleteReview,
  getReviewById,
  getReviewSummary,
  listReviews,
  moderateReview,
  updateReview,
} from "@/lib/api/reviews";
import type {
  CreateReviewInput,
  ModerateReviewInput,
  ReviewListQuery,
  UpdateReviewInput,
} from "@/types/review";

export const REVIEWS_QUERY_KEY = ["reviews"] as const;

export function useReviewsSummaryQuery(productId?: string, enabled = true) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, "summary", productId ?? "all"],
    queryFn: () => getReviewSummary(productId),
    enabled,
  });
}

export function useReviewsQuery(query: ReviewListQuery, enabled = true) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, "list", query],
    queryFn: () => listReviews(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useReviewDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, "detail", id],
    queryFn: () => getReviewById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateReviewInput) => createReview(input),
    onSuccess: (review) => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      toast.success(
        review.status === "approved"
          ? `Added and approved review by ${review.reviewerName}.`
          : `Saved review by ${review.reviewerName} (${review.status}).`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to create review right now.");
      }
    },
  });
}

export function useUpdateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateReviewInput }) =>
      updateReview(id, input),
    onSuccess: (review) => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      toast.success(`Updated review by ${review.reviewerName}.`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update review right now.");
      }
    },
  });
}

export function useModerateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ModerateReviewInput }) =>
      moderateReview(id, input),
    onSuccess: (review) => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      const actionVerb =
        review.status === "approved"
          ? "Approved"
          : review.status === "rejected"
            ? "Rejected"
            : "Moved to pending:";
      toast.success(`${actionVerb} review by ${review.reviewerName}.`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to update review moderation status."
      );
    },
  });
}

export function useDeleteReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({
        queryKey: [...REVIEWS_QUERY_KEY, "detail", id],
      });
      queryClient.invalidateQueries({
        queryKey: [...REVIEWS_QUERY_KEY, "summary"],
      });
      queryClient.invalidateQueries({
        queryKey: [...REVIEWS_QUERY_KEY, "list"],
      });
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      toast.success("Review deleted.");
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to delete review right now."
      );
    },
  });
}
