"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  changeOwnPassword,
  loginAdmin,
  logoutAdmin,
  logoutAllAdminSessions,
} from "@/lib/api/auth";
import { ApiError } from "@/lib/api/error";
import {
  getSafeReturnPath,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hasRole,
  isSuperAdmin,
} from "@/lib/auth/rbac";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearAuthSession,
  dismissSessionNotice,
  setAuthenticatedAdmin,
} from "@/store/slices/auth.slice";
import type { AdminRole } from "@/types/api";
import type {
  ChangePasswordPayload,
  LoginRequestPayload,
  PermissionKey,
} from "@/types/auth";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

export function useAuth() {
  const dispatch = useAppDispatch();
  const { admin, status, sessionNotice } = useAppSelector(
    (state) => state.auth
  );

  const checkRole = useCallback(
    (allowedRoles: readonly AdminRole[]) => hasRole(admin, allowedRoles),
    [admin]
  );

  const checkPermission = useCallback(
    (permission: PermissionKey) => hasPermission(admin, permission),
    [admin]
  );

  const checkAnyPermission = useCallback(
    (permissions: readonly PermissionKey[]) =>
      hasAnyPermission(admin, permissions),
    [admin]
  );

  const checkAllPermissions = useCallback(
    (permissions: readonly PermissionKey[]) =>
      hasAllPermissions(admin, permissions),
    [admin]
  );

  const clearNotice = useCallback(() => {
    dispatch(dismissSessionNotice());
  }, [dispatch]);

  return {
    admin,
    role: admin?.role ?? null,
    permissions: admin?.permissions ?? [],
    isSuperAdmin: isSuperAdmin(admin),
    status,
    sessionNotice,
    isAuthenticated: status === "authenticated" && admin !== null,
    isLoading: status === "idle" || status === "loading",
    hasRole: checkRole,
    hasPermission: checkPermission,
    hasAnyPermission: checkAnyPermission,
    hasAllPermissions: checkAllPermissions,
    clearNotice,
  };
}

interface UseLoginMutationOptions {
  returnTo?: string | null;
}

export function useLoginMutation(options: UseLoginMutationOptions = {}) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginRequestPayload) => loginAdmin(payload),
    onSuccess: (admin) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, admin);
      dispatch(setAuthenticatedAdmin(admin));
      toast.success(`Signed in as ${admin.fullName}`);
      router.replace(getSafeReturnPath(options.returnTo));
    },
  });
}

export function useChangePasswordMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => changeOwnPassword(payload),
    onSuccess: (admin) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, admin);
      dispatch(setAuthenticatedAdmin(admin));
      toast.success("Password updated and other sessions refreshed");
    },
  });
}

export function useLogoutMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => logoutAdmin(),
    onSuccess: async () => {
      await queryClient.cancelQueries();
      dispatch(clearAuthSession(null));
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      });
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      toast.success("Signed out");
      router.replace("/login");
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to sign out right now. Try again.";
      toast.error(message);
    },
  });
}

export function useLogoutAllMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => logoutAllAdminSessions(),
    onSuccess: async () => {
      await queryClient.cancelQueries();
      dispatch(clearAuthSession(null));
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      });
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      toast.success("Signed out from all devices");
      router.replace("/login");
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to sign out from all devices right now. Try again.";
      toast.error(message);
    },
  });
}
