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
  createLegalPage,
  deleteLegalPage,
  getLegalPageById,
  getLegalPageSummary,
  listLegalPages,
  reorderLegalPages,
  updateLegalPage,
  updateLegalPageStatus,
} from "@/lib/api/legal-pages";
import type {
  CreateLegalPageInput,
  LegalPageListQuery,
  LegalPageStatus,
  ReorderLegalPagesItem,
  UpdateLegalPageInput,
} from "@/types/legal-page";

export const LEGAL_PAGES_QUERY_KEY = ["legal-pages"] as const;

export function useLegalPagesSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: [...LEGAL_PAGES_QUERY_KEY, "summary"],
    queryFn: getLegalPageSummary,
    enabled,
  });
}

export function useLegalPagesQuery(query: LegalPageListQuery, enabled = true) {
  return useQuery({
    queryKey: [...LEGAL_PAGES_QUERY_KEY, "list", query],
    queryFn: () => listLegalPages(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useLegalPageDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: [...LEGAL_PAGES_QUERY_KEY, "detail", id],
    queryFn: () => getLegalPageById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateLegalPageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateLegalPageInput) => createLegalPage(input),
    onSuccess: (page) => {
      queryClient.invalidateQueries({ queryKey: LEGAL_PAGES_QUERY_KEY });
      toast.success(
        page.status === "published"
          ? `Published "${page.title}".`
          : `Saved draft "${page.title}".`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to create legal page right now.");
      }
    },
  });
}

export function useUpdateLegalPageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateLegalPageInput }) =>
      updateLegalPage(id, input),
    onSuccess: (page) => {
      queryClient.invalidateQueries({ queryKey: LEGAL_PAGES_QUERY_KEY });
      toast.success(`Saved changes to "${page.title}".`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update legal page right now.");
      }
    },
  });
}

export function useUpdateLegalPageStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LegalPageStatus }) =>
      updateLegalPageStatus(id, status),
    onSuccess: (page) => {
      queryClient.invalidateQueries({ queryKey: LEGAL_PAGES_QUERY_KEY });
      toast.success(
        page.status === "published"
          ? `Published "${page.title}".`
          : `Moved "${page.title}" back to draft.`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update legal page status right now.");
      }
    },
  });
}

export function useReorderLegalPagesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: ReorderLegalPagesItem[]) => reorderLegalPages(items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LEGAL_PAGES_QUERY_KEY });
      toast.success("Legal page display order updated.");
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to reorder legal pages."
      );
    },
  });
}

export function useDeleteLegalPageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteLegalPage(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({
        queryKey: [...LEGAL_PAGES_QUERY_KEY, "detail", id],
      });
      queryClient.invalidateQueries({
        queryKey: [...LEGAL_PAGES_QUERY_KEY, "summary"],
      });
      queryClient.invalidateQueries({
        queryKey: [...LEGAL_PAGES_QUERY_KEY, "list"],
      });
      toast.success("Legal page deleted.");
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to delete legal page right now.");
      }
    },
  });
}
