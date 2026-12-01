"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { AccessDenied } from "@/components/auth/access-denied";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BlockUserModal,
  UnblockUserModal,
} from "@/components/users/modals/block-unblock-user-modals";
import { EditUserProfileModal } from "@/components/users/modals/edit-user-profile-modal";
import { UserActionsMenu } from "@/components/users/user-actions-menu";
import {
  EmailVerificationBadge,
  UserStatusBadge,
} from "@/components/users/user-badges";
import { UserSummaryStrip } from "@/components/users/user-summary-strip";
import { useAuth } from "@/hooks/use-auth";
import { useUsersQuery, useUsersSummaryQuery } from "@/hooks/use-users";
import { ApiError } from "@/lib/api/error";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  toUtcDateBoundaryIso,
} from "@/lib/format";
import {
  CUSTOMER_SORT_PRESETS,
  CUSTOMER_STATUS_LABELS,
  CUSTOMER_STATUS_OPTIONS,
  type CustomerSortPresetKey,
} from "@/lib/users/schemas";
import type { CustomerAccountStatus, CustomerListItem } from "@/types/user";

function UsersSkeleton() {
  return (
    <div className="divide-y divide-border" aria-label="Loading customers">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="hidden h-5 w-28 sm:block" />
          <Skeleton className="hidden h-5 w-24 md:block" />
          <Skeleton className="hidden h-5 w-24 lg:block" />
          <Skeleton className="h-7 w-10" />
        </div>
      ))}
    </div>
  );
}

function CustomerSpendSummary({ user }: { user: CustomerListItem }) {
  const inr = Number(user.totalSpent.INR);
  const usd = Number(user.totalSpent.USD);

  if (inr <= 0 && usd <= 0) {
    return <span className="text-xs text-muted-foreground">No paid spend</span>;
  }

  return (
    <div className="space-y-0.5 tabular-nums text-xs">
      {inr > 0 ? (
        <p className="font-medium text-foreground">
          {formatCurrency(user.totalSpent.INR, "INR")}
        </p>
      ) : null}
      {usd > 0 ? (
        <p className="font-medium text-foreground">
          {formatCurrency(user.totalSpent.USD, "USD")}
        </p>
      ) : null}
    </div>
  );
}

export function UsersManager() {
  const { hasPermission } = useAuth();
  const canRead = hasPermission("users:read");
  const canUpdate = hasPermission("users:update");
  const canBlock = hasPermission("users:block");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | CustomerAccountStatus>(
    ""
  );
  const [verifiedFilter, setVerifiedFilter] = useState<"" | "true" | "false">(
    ""
  );
  const [hasOrdersFilter, setHasOrdersFilter] = useState<
    "" | "true" | "false"
  >("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortPreset, setSortPreset] = useState<CustomerSortPresetKey>("newest");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [editingUser, setEditingUser] = useState<CustomerListItem | null>(null);
  const [blockingUser, setBlockingUser] = useState<CustomerListItem | null>(
    null
  );
  const [unblockingUser, setUnblockingUser] = useState<CustomerListItem | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeSort = CUSTOMER_SORT_PRESETS[sortPreset];
  const dateFromIso = toUtcDateBoundaryIso(dateFrom, "start");
  const dateToIso = toUtcDateBoundaryIso(dateTo, "end");

  const summaryQuery = useUsersSummaryQuery(
    {
      dateFrom: dateFromIso,
      dateTo: dateToIso,
    },
    canRead
  );

  const usersQuery = useUsersQuery(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      isEmailVerified:
        verifiedFilter === "" ? undefined : verifiedFilter === "true",
      hasOrders:
        hasOrdersFilter === "" ? undefined : hasOrdersFilter === "true",
      dateFrom: dateFromIso,
      dateTo: dateToIso,
      sortBy: activeSort.sortBy,
      sortOrder: activeSort.sortOrder,
    },
    canRead
  );

  if (!canRead) {
    return (
      <AccessDenied
        title="Users access restricted"
        description="You need the users:read permission to inspect customer accounts, order history, and addresses."
        requiredPermissions={["users:read"]}
      />
    );
  }

  const users = usersQuery.data?.users ?? [];
  const pagination = usersQuery.data?.pagination ?? {
    page,
    limit,
    totalItems: 0,
    totalPages: 1,
  };

  const hasActiveFilters =
    debouncedSearch !== "" ||
    statusFilter !== "" ||
    verifiedFilter !== "" ||
    hasOrdersFilter !== "" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    sortPreset !== "newest";

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setVerifiedFilter("");
    setHasOrdersFilter("");
    setDateFrom("");
    setDateTo("");
    setSortPreset("newest");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Inspect storefront customer accounts, saved delivery addresses, multi-currency order activity, contact updates, and account blocking."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="muted" className="tabular-nums">
              {pagination.totalItems} total
            </Badge>
            {!canUpdate && !canBlock ? (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Read-only access
              </Badge>
            ) : null}
          </div>
        }
      />

      <UserSummaryStrip
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        onQuickFilterStatus={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
        onQuickFilterVerified={(verified) => {
          setVerifiedFilter(
            verified === undefined ? "" : verified ? "true" : "false"
          );
          setPage(1);
        }}
        onQuickFilterHasOrders={(hasOrders) => {
          setHasOrdersFilter(
            hasOrders === undefined ? "" : hasOrders ? "true" : "false"
          );
          setPage(1);
        }}
      />

      <Card className="overflow-hidden">
        {/* Filter & Sort Toolbar */}
        <div className="space-y-3 border-b border-border bg-muted/25 px-4 py-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search customer name, email, or phone..."
                aria-label="Search customers"
                className="pr-8 pl-9"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by account status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.target.value as "" | CustomerAccountStatus
                  );
                  setPage(1);
                }}
                className="h-9 w-auto min-w-[136px]"
              >
                <option value="">All statuses</option>
                {CUSTOMER_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {CUSTOMER_STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter by email verification"
                value={verifiedFilter}
                onChange={(event) => {
                  setVerifiedFilter(
                    event.target.value as "" | "true" | "false"
                  );
                  setPage(1);
                }}
                className="h-9 w-auto min-w-[144px]"
              >
                <option value="">All emails</option>
                <option value="true">Verified emails</option>
                <option value="false">Unverified emails</option>
              </Select>

              <Select
                aria-label="Filter by order history"
                value={hasOrdersFilter}
                onChange={(event) => {
                  setHasOrdersFilter(
                    event.target.value as "" | "true" | "false"
                  );
                  setPage(1);
                }}
                className="h-9 w-auto min-w-[138px]"
              >
                <option value="">All activity</option>
                <option value="true">With orders</option>
                <option value="false">No orders</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Joined range:</span>
              <Input
                type="date"
                aria-label="Filter joined from date"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
                className="h-8 w-[142px] text-xs tabular-nums"
              />
              <span>to</span>
              <Input
                type="date"
                aria-label="Filter joined to date"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
                className="h-8 w-[142px] text-xs tabular-nums"
              />
            </div>

            <div className="flex items-center gap-2">
              <Select
                aria-label="Sort customers"
                value={sortPreset}
                onChange={(event) => {
                  setSortPreset(event.target.value as CustomerSortPresetKey);
                  setPage(1);
                }}
                className="h-8 w-auto min-w-[152px] text-xs"
              >
                {(
                  Object.keys(CUSTOMER_SORT_PRESETS) as CustomerSortPresetKey[]
                ).map((key) => (
                  <option key={key} value={key}>
                    {CUSTOMER_SORT_PRESETS[key].label}
                  </option>
                ))}
              </Select>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 cursor-pointer gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Content States */}
        {usersQuery.isLoading ? (
          <UsersSkeleton />
        ) : usersQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Unable to load customers"
              message={
                usersQuery.error instanceof ApiError
                  ? usersQuery.error.message
                  : "Something went wrong while fetching customers."
              }
              onRetry={() => usersQuery.refetch()}
            />
          </div>
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="size-5" aria-hidden="true" />}
              title={
                hasActiveFilters
                  ? "No customers match your filters"
                  : "No customer accounts yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing search terms or adjusting account status, verification, or date filters."
                  : "Storefront customer accounts will appear here after registration or checkout."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="cursor-pointer"
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-3.5 py-3">Status &amp; email</th>
                    <th className="px-3.5 py-3">Orders</th>
                    <th className="px-3.5 py-3">Total spend</th>
                    <th className="px-3.5 py-3">Activity</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {users.map((user) => {
                    const displayName = user.fullName || "Unnamed customer";
                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="max-w-[280px] px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            <Avatar
                              name={user.fullName || user.email}
                              size="md"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/users/${user.id}`}
                                className="block truncate font-semibold text-foreground transition-colors hover:text-brand hover:underline"
                              >
                                {displayName}
                              </Link>
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {user.email}
                              </p>
                              {user.phone ? (
                                <p className="truncate text-xs tabular-nums text-muted-foreground">
                                  {user.phone}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1.5">
                            <UserStatusBadge status={user.status} />
                            <EmailVerificationBadge
                              verified={user.isEmailVerified}
                            />
                          </div>
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <p className="tabular-nums font-medium text-foreground">
                            {user.orderCount} order
                            {user.orderCount === 1 ? "" : "s"}
                          </p>
                          <p className="tabular-nums text-xs text-muted-foreground">
                            {user.paidOrderCount} paid
                          </p>
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <CustomerSpendSummary user={user} />
                        </td>

                        <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                          <p className="tabular-nums text-xs text-foreground">
                            {user.lastLoginAt
                              ? `Signed in ${formatDateTime(user.lastLoginAt)}`
                              : "Never signed in"}
                          </p>
                          <p className="tabular-nums text-[0.7rem] text-muted-foreground">
                            {user.createdAt
                              ? `Joined ${formatDate(user.createdAt)}`
                              : "—"}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-middle text-right">
                          <UserActionsMenu
                            user={user}
                            canUpdate={canUpdate}
                            canBlock={canBlock}
                            onEdit={setEditingUser}
                            onBlock={setBlockingUser}
                            onUnblock={setUnblockingUser}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-border lg:hidden">
              {users.map((user) => {
                const displayName = user.fullName || "Unnamed customer";
                return (
                  <div key={user.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={user.fullName || user.email} size="md" />
                        <div className="min-w-0">
                          <Link
                            href={`/users/${user.id}`}
                            className="block truncate text-sm font-semibold text-foreground hover:text-brand hover:underline"
                          >
                            {displayName}
                          </Link>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {user.email}
                          </p>
                          {user.phone ? (
                            <p className="truncate text-xs tabular-nums text-muted-foreground">
                              {user.phone}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <UserActionsMenu
                        user={user}
                        canUpdate={canUpdate}
                        canBlock={canBlock}
                        onEdit={setEditingUser}
                        onBlock={setBlockingUser}
                        onUnblock={setUnblockingUser}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <UserStatusBadge status={user.status} />
                      <EmailVerificationBadge verified={user.isEmailVerified} />
                      <Badge variant="outline" className="tabular-nums text-xs">
                        {user.orderCount} order{user.orderCount === 1 ? "" : "s"} (
                        {user.paidOrderCount} paid)
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <CustomerSpendSummary user={user} />
                      <span className="tabular-nums">
                        {user.createdAt
                          ? `Joined ${formatDate(user.createdAt)}`
                          : "—"}
                      </span>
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
              itemLabelSingular="user"
              itemLabelPlural="users"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      <EditUserProfileModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
      />

      <BlockUserModal
        user={blockingUser}
        onClose={() => setBlockingUser(null)}
      />

      <UnblockUserModal
        user={unblockingUser}
        onClose={() => setUnblockingUser(null)}
      />
    </div>
  );
}
