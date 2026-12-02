"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/error";
import {
  createFaq,
  deleteFaq,
  getFaqById,
  getFaqSummary,
  listFaqs,
  reorderFaqs,
  updateFaq,
  updateFaqStatus,
} from "@/lib/api/faqs";
import type {
  CreateFaqInput,
  FaqListQuery,
  FaqStatus,
  ReorderFaqsItem,
  UpdateFaqInput,
} from "@/types/faq";

export const FAQS_QUERY_KEY = ["faqs"] as const;

export function useFaqsSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: [...FAQS_QUERY_KEY, "summary"],
    queryFn: getFaqSummary,
    enabled,
  });
}

export function useFaqsQuery(query: FaqListQuery, enabled = true) {
  return useQuery({
    queryKey: [...FAQS_QUERY_KEY, "list", query],
    queryFn: () => listFaqs(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFaqDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: [...FAQS_QUERY_KEY, "detail", id],
    queryFn: () => getFaqById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateFaqMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateFaqInput) => createFaq(input),
    onSuccess: (faq) => {
      queryClient.invalidateQueries({ queryKey: FAQS_QUERY_KEY });
      toast.success(
        faq.status === "published"
          ? `Published FAQ "${faq.question}".`
          : `Saved draft FAQ "${faq.question}".`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to create FAQ right now.");
      }
    },
  });
}

export function useUpdateFaqMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateFaqInput }) =>
      updateFaq(id, input),
    onSuccess: (faq) => {
      queryClient.invalidateQueries({ queryKey: FAQS_QUERY_KEY });
      toast.success(`Updated FAQ "${faq.question}".`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update FAQ right now.");
      }
    },
  });
}

export function useUpdateFaqStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: FaqStatus }) =>
      updateFaqStatus(id, status),
    onSuccess: (faq) => {
      queryClient.invalidateQueries({ queryKey: FAQS_QUERY_KEY });
      toast.success(
        faq.status === "published"
          ? `Published FAQ "${faq.question}".`
          : `Moved FAQ "${faq.question}" to draft.`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update FAQ status right now.");
      }
    },
  });
}

export function useReorderFaqsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: ReorderFaqsItem[]) => reorderFaqs(items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FAQS_QUERY_KEY });
      toast.success("FAQ display order updated.");
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to reorder FAQs."
      );
    },
  });
}

export function useDeleteFaqMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteFaq(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({
        queryKey: [...FAQS_QUERY_KEY, "detail", id],
      });
      queryClient.invalidateQueries({
        queryKey: [...FAQS_QUERY_KEY, "summary"],
      });
      queryClient.invalidateQueries({
        queryKey: [...FAQS_QUERY_KEY, "list"],
      });
      toast.success("FAQ deleted.");
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to delete FAQ right now.");
      }
    },
  });
}
