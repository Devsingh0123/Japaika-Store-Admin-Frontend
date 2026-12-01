"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createAdmin,
  deleteAdmin,
  getAdminById,
  getAdminsSummary,
  getPermissionsCatalog,
  listAdmins,
  replaceAdminPermissions,
  resetAdminPassword,
  revokeAdminSessions,
  updateAdmin,
  updateAdminStatus,
} from "@/lib/api/admins";
import { ApiError } from "@/lib/api/error";
import type {
  AdminListQuery,
  CreateAdminInput,
  ReplacePermissionsInput,
  ResetAdminPasswordInput,
  UpdateAdminInput,
  UpdateAdminStatusInput,
} from "@/types/admin";

export const ADMINS_QUERY_KEY = ["admins"] as const;
export const PERMISSIONS_CATALOG_QUERY_KEY = ["admins", "permissions"] as const;

export function usePermissionsCatalogQuery(enabled = true) {
  return useQuery({
    queryKey: PERMISSIONS_CATALOG_QUERY_KEY,
    queryFn: getPermissionsCatalog,
    staleTime: 1000 * 60 * 10,
    enabled,
  });
}

export function useAdminsSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: [...ADMINS_QUERY_KEY, "summary"],
    queryFn: getAdminsSummary,
    enabled,
  });
}

export function useAdminsQuery(query: AdminListQuery, enabled = true) {
  return useQuery({
    queryKey: [...ADMINS_QUERY_KEY, "list", query],
    queryFn: () => listAdmins(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAdminDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: [...ADMINS_QUERY_KEY, "detail", id],
    queryFn: () => getAdminById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAdminInput) => createAdmin(input),
    onSuccess: (admin) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(`Admin account "${admin.fullName}" created.`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to create admin account."
      );
    },
  });
}

export function useUpdateAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAdminInput }) =>
      updateAdmin(id, input),
    onSuccess: (admin) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(`Updated "${admin.fullName}".`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to update admin account."
      );
    },
  });
}

export function useReplaceAdminPermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ReplacePermissionsInput;
    }) => replaceAdminPermissions(id, input),
    onSuccess: (admin) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(
        `Saved ${admin.permissions.length} permission${
          admin.permissions.length === 1 ? "" : "s"
        } for "${admin.fullName}".`
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to update admin permissions."
      );
    },
  });
}

export function useUpdateAdminStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateAdminStatusInput;
    }) => updateAdminStatus(id, input),
    onSuccess: ({ admin, revokedSessionsCount }) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      if (admin.status === "suspended") {
        toast.success(
          revokedSessionsCount > 0
            ? `Suspended "${admin.fullName}" and revoked ${revokedSessionsCount} session${
                revokedSessionsCount === 1 ? "" : "s"
              }.`
            : `Suspended "${admin.fullName}".`
        );
      } else {
        toast.success(`Activated "${admin.fullName}".`);
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to update account status."
      );
    },
  });
}

export function useResetAdminPasswordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ResetAdminPasswordInput;
    }) => resetAdminPassword(id, input),
    onSuccess: ({ admin, revokedSessionsCount }) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(
        revokedSessionsCount > 0
          ? `Password reset for "${admin.fullName}" (${revokedSessionsCount} session${
              revokedSessionsCount === 1 ? "" : "s"
            } revoked).`
          : `Password reset for "${admin.fullName}".`
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to reset admin password."
      );
    },
  });
}

export function useRevokeAdminSessionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => revokeAdminSessions(id),
    onSuccess: ({ revokedSessionsCount }) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(
        revokedSessionsCount > 0
          ? `Revoked ${revokedSessionsCount} active session${
              revokedSessionsCount === 1 ? "" : "s"
            }.`
          : "No active sessions needed revocation."
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to revoke admin sessions."
      );
    },
  });
}

export function useDeleteAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAdmin(id),
    onSuccess: ({ revokedSessionsCount }) => {
      queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      toast.success(
        revokedSessionsCount > 0
          ? `Admin deleted and ${revokedSessionsCount} session${
              revokedSessionsCount === 1 ? "" : "s"
            } revoked.`
          : "Admin account deleted."
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to delete admin account."
      );
    },
  });
}
