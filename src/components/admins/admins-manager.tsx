"use client";

import { useEffect, useState } from "react";
import {
  KeyRound,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { AdminActionsMenu } from "@/components/admins/admin-actions-menu";
import { AdminFormModal } from "@/components/admins/admin-form-modal";
import {
  AdminStatusConfirmDialog,
  DeleteAdminDialog,
  RevokeSessionsDialog,
} from "@/components/admins/admin-governance-dialogs";
import { AdminPermissionsModal } from "@/components/admins/admin-permissions-modal";
import { AdminSummaryStrip } from "@/components/admins/admin-summary-strip";
import {
  AdminPermissionsBadge,
  AdminRoleBadge,
  AdminStatusBadge,
} from "@/components/admins/admin-badges";
import { ResetPasswordModal } from "@/components/admins/reset-password-modal";
import { AccessDenied } from "@/components/auth/access-denied";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminsQuery,
  useAdminsSummaryQuery,
  usePermissionsCatalogQuery,
} from "@/hooks/use-admins";
import { useAuth } from "@/hooks/use-auth";
import {
  ADMIN_SORT_PRESETS,
  ADMIN_STATUS_LABELS,
  ADMIN_STATUS_OPTIONS,
  type AdminSortPresetKey,
} from "@/lib/admins/schemas";
import { ApiError } from "@/lib/api/error";
import { DEFAULT_PERMISSION_MODULES } from "@/lib/auth/permissions";
import { ADMIN_ROLE_LABELS } from "@/lib/auth/rbac";
import { formatDate, formatDateTime } from "@/lib/format";
import type { AdminAccount } from "@/types/admin";
import {
  ADMIN_ROLES,
  type AdminAccountStatus,
  type AdminRole,
} from "@/types/api";
import type { PermissionKey } from "@/types/auth";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function AdminsSkeleton() {
  return (
    <div className="divide-y divide-border" aria-label="Loading admin accounts">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="hidden h-5 w-24 sm:block" />
          <Skeleton className="hidden h-5 w-28 md:block" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>
  );
}

export function AdminsManager() {
  const { admin: currentAdmin, isSuperAdmin } = useAuth();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | AdminRole>("");
  const [statusFilter, setStatusFilter] = useState<"" | AdminAccountStatus>("");
  const [permissionFilter, setPermissionFilter] = useState<"" | PermissionKey>(
    ""
  );
  const [sortPreset, setSortPreset] = useState<AdminSortPresetKey>("newest");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);
  const [permissionsModalAdmin, setPermissionsModalAdmin] =
    useState<AdminAccount | null>(null);
  const [resetPasswordAdmin, setResetPasswordAdmin] =
    useState<AdminAccount | null>(null);
  const [statusConfirmAdmin, setStatusConfirmAdmin] =
    useState<AdminAccount | null>(null);
  const [revokeSessionsAdmin, setRevokeSessionsAdmin] =
    useState<AdminAccount | null>(null);
  const [deletingAdmin, setDeletingAdmin] = useState<AdminAccount | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeSort = ADMIN_SORT_PRESETS[sortPreset];

  const permissionsCatalogQuery = usePermissionsCatalogQuery(isSuperAdmin);
  const summaryQuery = useAdminsSummaryQuery(isSuperAdmin);
  const adminsQuery = useAdminsQuery(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      permission: permissionFilter || undefined,
      sortBy: activeSort.sortBy,
      sortOrder: activeSort.sortOrder,
    },
    isSuperAdmin
  );

  if (!isSuperAdmin) {
    return (
      <AccessDenied
        title="Admin governance restricted"
        description="Managing portal accounts, roles, and granular permissions is exclusive to Super Admins."
        allowedRoles={["super_admin"]}
      />
    );
  }

  const modules =
    permissionsCatalogQuery.data?.modules ?? DEFAULT_PERMISSION_MODULES;
  const totalCatalogCount = permissionsCatalogQuery.data?.keys.length ?? 28;
  const items = adminsQuery.data?.items ?? [];
  const pagination = adminsQuery.data?.pagination ?? {
    page,
    limit,
    totalItems: 0,
    totalPages: 1,
  };

  const hasActiveFilters =
    debouncedSearch !== "" ||
    roleFilter !== "" ||
    statusFilter !== "" ||
    permissionFilter !== "" ||
    sortPreset !== "newest";

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setPermissionFilter("");
    setSortPreset("newest");
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingAdmin(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (account: AdminAccount) => {
    setEditingAdmin(account);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Users"
        count={pagination.totalItems}
        description="Create portal accounts, assign three-tier roles, and configure explicit per-action permissions with session governance."
        badge={
          <Badge variant="outline" className="gap-1">
            <ShieldCheck className="size-3 text-brand" aria-hidden="true" />
            Super Admin Governance
          </Badge>
        }
        actions={
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="h-9 cursor-pointer px-3.5 shadow-[var(--shadow-xs)]"
          >
            <Plus className="size-4" aria-hidden="true" />
            New admin
          </Button>
        }
      />

      <AdminSummaryStrip
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        onQuickFilterRole={(role) => {
          setRoleFilter(role);
          setPage(1);
        }}
        onQuickFilterStatus={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
      />

      <Card className="overflow-hidden">
        {/* Filter & Sort Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_150px_145px_minmax(190px,1fr)_165px]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or email..."
                aria-label="Search admin accounts"
                className="pr-9 pl-9"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 inline-flex w-9 cursor-pointer items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <Select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as "" | AdminRole);
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              {ADMIN_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {ADMIN_ROLE_LABELS[roleKey]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "" | AdminAccountStatus);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {ADMIN_STATUS_OPTIONS.map((statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {ADMIN_STATUS_LABELS[statusKey]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by permission"
              value={permissionFilter}
              onChange={(e) => {
                setPermissionFilter(e.target.value as "" | PermissionKey);
                setPage(1);
              }}
            >
              <option value="">All permissions</option>
              {modules.map((mod) => (
                <optgroup key={mod.module} label={mod.moduleLabel}>
                  {mod.permissions.map((perm) => (
                    <option key={perm.key} value={perm.key}>
                      {perm.key}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>

            <Select
              aria-label="Sort admin accounts"
              value={sortPreset}
              onChange={(e) => {
                setSortPreset(e.target.value as AdminSortPresetKey);
                setPage(1);
              }}
            >
              {(Object.keys(ADMIN_SORT_PRESETS) as AdminSortPresetKey[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {ADMIN_SORT_PRESETS[key].label}
                  </option>
                )
              )}
            </Select>
          </div>

          {hasActiveFilters ? (
            <div className="flex items-center justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 cursor-pointer px-2.5 text-xs"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters
              </Button>
            </div>
          ) : null}
        </div>

        {/* Table & Mobile Cards */}
        {adminsQuery.isLoading ? (
          <AdminsSkeleton />
        ) : adminsQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load admin accounts"
              message={
                adminsQuery.error instanceof ApiError
                  ? adminsQuery.error.message
                  : "Something went wrong while fetching portal accounts."
              }
              onRetry={() => adminsQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "No accounts match these filters"
                  : "No admin accounts found"
              }
              description={
                hasActiveFilters
                  ? "Try clearing your search, role, status, or permission filter."
                  : "Create your first delegated Admin or Employee account to grant scoped portal access."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetFilters}
                  >
                    Reset filters
                  </Button>
                ) : (
                  <Button type="button" onClick={handleOpenCreate}>
                    <Plus className="size-4" aria-hidden="true" />
                    New admin
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-[0.72rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Account</th>
                    <th className="px-3.5 py-3">Role</th>
                    <th className="px-3.5 py-3">Permissions</th>
                    <th className="px-3.5 py-3">Status &amp; Sessions</th>
                    <th className="px-3.5 py-3">Last Login</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {items.map((account) => {
                    const isSelf =
                      Boolean(currentAdmin?.id) &&
                      account.id === currentAdmin?.id;

                    return (
                      <tr
                        key={account.id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="max-w-[260px] px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground">
                              {getInitials(account.fullName)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(account)}
                                  className="cursor-pointer truncate text-left font-semibold text-foreground hover:text-brand hover:underline"
                                >
                                  {account.fullName}
                                </button>
                                {isSelf ? (
                                  <Badge
                                    variant="muted"
                                    className="px-1.5 py-0 text-[0.65rem]"
                                  >
                                    You
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {account.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <AdminRoleBadge role={account.role} />
                        </td>

                        <td className="px-3.5 py-3.5 align-middle">
                          {account.role === "super_admin" ? (
                            <AdminPermissionsBadge
                              role={account.role}
                              count={totalCatalogCount}
                              totalCatalogCount={totalCatalogCount}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPermissionsModalAdmin(account)}
                              className="cursor-pointer rounded-md transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              title="Click to edit assigned permissions"
                            >
                              <AdminPermissionsBadge
                                role={account.role}
                                count={account.permissions.length}
                                totalCatalogCount={totalCatalogCount}
                              />
                            </button>
                          )}
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <AdminStatusBadge status={account.status} />
                            <span className="text-[0.72rem] tabular-nums text-muted-foreground">
                              {account.activeSessionCount} active session
                              {account.activeSessionCount === 1 ? "" : "s"}
                            </span>
                          </div>
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <p className="text-xs tabular-nums text-foreground">
                            {account.lastLoginAt
                              ? formatDateTime(account.lastLoginAt)
                              : "Never signed in"}
                          </p>
                          <p className="text-[0.7rem] tabular-nums text-muted-foreground">
                            Created {formatDate(account.createdAt)}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-middle text-right">
                          <AdminActionsMenu
                            admin={account}
                            isSelf={isSelf}
                            onEdit={handleOpenEdit}
                            onEditPermissions={setPermissionsModalAdmin}
                            onResetPassword={setResetPasswordAdmin}
                            onToggleStatus={setStatusConfirmAdmin}
                            onRevokeSessions={setRevokeSessionsAdmin}
                            onDelete={setDeletingAdmin}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-border md:hidden">
              {items.map((account) => {
                const isSelf =
                  Boolean(currentAdmin?.id) && account.id === currentAdmin?.id;

                return (
                  <div key={account.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground">
                          {getInitials(account.fullName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(account)}
                              className="cursor-pointer truncate text-sm font-semibold text-foreground hover:text-brand"
                            >
                              {account.fullName}
                            </button>
                            {isSelf ? (
                              <Badge
                                variant="muted"
                                className="px-1.5 py-0 text-[0.65rem]"
                              >
                                You
                              </Badge>
                            ) : null}
                          </div>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {account.email}
                          </p>
                        </div>
                      </div>

                      <AdminActionsMenu
                        admin={account}
                        isSelf={isSelf}
                        onEdit={handleOpenEdit}
                        onEditPermissions={setPermissionsModalAdmin}
                        onResetPassword={setResetPasswordAdmin}
                        onToggleStatus={setStatusConfirmAdmin}
                        onRevokeSessions={setRevokeSessionsAdmin}
                        onDelete={setDeletingAdmin}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <AdminRoleBadge role={account.role} />
                      <AdminStatusBadge status={account.status} />
                      <AdminPermissionsBadge
                        role={account.role}
                        count={account.permissions.length}
                        totalCatalogCount={totalCatalogCount}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {account.activeSessionCount} active session
                        {account.activeSessionCount === 1 ? "" : "s"}
                      </span>
                      {account.role !== "super_admin" ? (
                        <button
                          type="button"
                          onClick={() => setPermissionsModalAdmin(account)}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-brand hover:underline"
                        >
                          <KeyRound className="size-3" aria-hidden="true" />
                          Manage permissions
                        </button>
                      ) : (
                        <span className="tabular-nums">
                          {account.lastLoginAt
                            ? `Login ${formatDate(account.lastLoginAt)}`
                            : "Never signed in"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationBar
              page={pagination.page}
              limit={pagination.limit}
              totalItems={pagination.totalItems}
              totalPages={pagination.totalPages}
              itemLabelSingular="account"
              itemLabelPlural="accounts"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      {/* Modals & Governance Dialogs */}
      <AdminFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingAdmin={editingAdmin}
        currentAdminId={currentAdmin?.id}
        permissionModules={modules}
      />

      <AdminPermissionsModal
        admin={permissionsModalAdmin}
        permissionModules={modules}
        onClose={() => setPermissionsModalAdmin(null)}
      />

      <ResetPasswordModal
        admin={resetPasswordAdmin}
        onClose={() => setResetPasswordAdmin(null)}
      />

      <AdminStatusConfirmDialog
        admin={statusConfirmAdmin}
        onClose={() => setStatusConfirmAdmin(null)}
      />

      <RevokeSessionsDialog
        admin={revokeSessionsAdmin}
        onClose={() => setRevokeSessionsAdmin(null)}
      />

      <DeleteAdminDialog
        admin={deletingAdmin}
        onClose={() => setDeletingAdmin(null)}
      />
    </div>
  );
}
