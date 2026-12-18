"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { DASHBOARD_QUERY_KEY } from "@/hooks/use-dashboard";
import { ApiError } from "@/lib/api/error";
import {
  blockUser,
  getUserById,
  getUserSummary,
  listUsers,
  unblockUser,
  updateUserProfile,
} from "@/lib/api/users";
import type {
  BlockCustomerInput,
  CustomerListQuery,
  CustomerSummaryQuery,
  UnblockCustomerInput,
  UpdateCustomerProfileInput,
} from "@/types/user";

export const USERS_QUERY_KEY = ["users"] as const;

export function useUsersSummaryQuery(
  query: CustomerSummaryQuery = {},
  enabled = true
) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, "summary", query],
    queryFn: () => getUserSummary(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUsersQuery(query: CustomerListQuery, enabled = true) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, "list", query],
    queryFn: () => listUsers(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUserDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: [...USERS_QUERY_KEY, "detail", id],
    queryFn: () => getUserById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useUpdateUserProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateCustomerProfileInput;
    }) => updateUserProfile(id, input),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      toast.success(
        `Updated contact details for ${user.fullName || user.email}.`
      );
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to update customer profile right now.");
      }
    },
  });
}

export function useBlockUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: BlockCustomerInput }) =>
      blockUser(id, input),
    onSuccess: ({ user, revokedSessionsCount, invalidatedOtpsCount }) => {
      queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      const revocations: string[] = [];
      if (revokedSessionsCount > 0) {
        revocations.push(
          `${revokedSessionsCount} session${
            revokedSessionsCount === 1 ? "" : "s"
          } revoked`
        );
      }
      if (invalidatedOtpsCount > 0) {
        revocations.push(
          `${invalidatedOtpsCount} pending OTP${
            invalidatedOtpsCount === 1 ? "" : "s"
          } invalidated`
        );
      }
      const suffix =
        revocations.length > 0 ? ` (${revocations.join(", ")})` : "";
      toast.success(`Blocked ${user.fullName || user.email}${suffix}.`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to block customer account right now.");
      }
    },
  });
}

export function useUnblockUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input = {},
    }: {
      id: string;
      input?: UnblockCustomerInput;
    }) => unblockUser(id, input),
    onSuccess: ({ user }) => {
      queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      toast.success(`Unblocked ${user.fullName || user.email}.`);
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        toast.error("Unable to unblock customer account right now.");
      }
    },
  });
}
