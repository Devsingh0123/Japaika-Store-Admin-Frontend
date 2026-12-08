"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Calendar,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Star,
  User as UserIcon,
  DollarSign,
} from "lucide-react";
import { AccessDenied } from "@/components/auth/access-denied";
import { CopyButton } from "@/components/common/copy-button";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { PaginationBar } from "@/components/common/pagination-bar";
import {
  OrderStatusBadge,
  PaymentMethodBadge,
  PaymentStatusBadge,
} from "@/components/orders/order-badges";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BlockUserModal,
  UnblockUserModal,
} from "@/components/users/modals/block-unblock-user-modals";
import { EditUserProfileModal } from "@/components/users/modals/edit-user-profile-modal";
import {
  AddressLabelBadge,
  EmailVerificationBadge,
  UserStatusBadge,
} from "@/components/users/user-badges";
import { useAuth } from "@/hooks/use-auth";
import { useOrdersQuery } from "@/hooks/use-orders";
import { useUserDetailQuery } from "@/hooks/use-users";
import { ApiError } from "@/lib/api/error";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS } from "@/lib/orders/schemas";
import type { OrderStatus } from "@/types/order";
import type { CustomerAddress } from "@/types/user";

type UserDetailTab = "overview" | "orders" | "addresses";

function UserDetailSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading customer details">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-3 h-7 w-20" />
            <Skeleton className="mt-2 h-3.5 w-32" />
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-40 w-full" />
      </Card>
    </div>
  );
}

function formatAddressBlock(addr: CustomerAddress): string {
  const lines = [
    addr.fullName,
    addr.addressLine1,
    addr.addressLine2,
    addr.landmark ? `Landmark: ${addr.landmark}` : null,
    [addr.city, addr.district, addr.state, addr.postalCode]
      .filter(Boolean)
      .join(", "),
    addr.country,
    addr.phone ? `Phone: ${addr.phone}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

function AddressCard({ address }: { address: CustomerAddress }) {
  const formattedText = formatAddressBlock(address);

  return (
    <Card className="flex flex-col justify-between p-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <AddressLabelBadge label={address.label} />
            {address.isDefault ? (
              <Badge variant="brand">Default address</Badge>
            ) : null}
          </div>
          <CopyButton
            value={formattedText}
            ariaLabel={`Copy ${address.label} address`}
            toastMessage="Customer address copied."
          />
        </div>

        <address className="space-y-0.5 text-xs not-italic leading-5 text-foreground/90">
          <p className="text-sm font-semibold text-foreground">
            {address.fullName}
          </p>
          <p>{address.addressLine1}</p>
          {address.addressLine2 ? <p>{address.addressLine2}</p> : null}
          {address.landmark ? (
            <p className="text-muted-foreground">
              Landmark: {address.landmark}
            </p>
          ) : null}
          <p>
            {[address.city, address.district, address.state, address.postalCode]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p className="font-medium text-foreground">{address.country}</p>
          <p className="pt-1 tabular-nums text-muted-foreground">
            Phone: {address.phone}
          </p>
        </address>
      </div>

      {address.updatedAt || address.createdAt ? (
        <p className="mt-3 border-t border-border pt-2.5 text-[0.7rem] tabular-nums text-muted-foreground">
          Updated {formatDateTime(address.updatedAt ?? address.createdAt, "—")}
        </p>
      ) : null}
    </Card>
  );
}

export function UserDetailView({ userId }: { userId: string }) {
  const { hasPermission } = useAuth();
  const canRead = hasPermission("users:read");
  const canUpdate = hasPermission("users:update");
  const canBlock = hasPermission("users:block");
  const canReadOrders = hasPermission("orders:read");
  const canReadReviews = hasPermission("reviews:read");

  const [activeTab, setActiveTab] = useState<UserDetailTab>("overview");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"" | OrderStatus>(
    ""
  );
  const [orderPage, setOrderPage] = useState(1);
  const [orderLimit, setOrderLimit] = useState(10);

  const [editOpen, setEditOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [unblockOpen, setUnblockOpen] = useState(false);

  const userQuery = useUserDetailQuery(userId, canRead);
  const fullOrdersQuery = useOrdersQuery(
    {
      userId,
      page: orderPage,
      limit: orderLimit,
      status: orderStatusFilter || undefined,
      sortBy: "createdAt",
      sortOrder: "desc",
    },
    canRead && canReadOrders && activeTab === "orders"
  );

  if (!canRead) {
    return (
      <AccessDenied
        title="Customer details restricted"
        description="You need the users:read permission to inspect customer profiles, saved addresses, and order activity."
        requiredPermissions={["users:read"]}
      />
    );
  }

  if (userQuery.isLoading) {
    return <UserDetailSkeleton />;
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <div className="space-y-4">
        <Link
          href="/users"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Users
        </Link>
        <ErrorState
          title="Unable to load customer account"
          message={
            userQuery.error instanceof ApiError
              ? userQuery.error.message
              : "Customer account not found or unavailable."
          }
          onRetry={() => userQuery.refetch()}
        />
      </div>
    );
  }

  const user = userQuery.data;
  const displayName = user.fullName || "Unnamed customer";
  const defaultAddress =
    user.addresses.find((a) => a.isDefault) ?? user.addresses[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/users"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Users
        </Link>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>User ID:</span>
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] text-foreground">
            {user.id}
          </code>
          <CopyButton
            value={user.id}
            ariaLabel="Copy user ID"
            toastMessage="User ID copied."
          />
        </div>
      </div>

      <PageHeader
        title={displayName}
        description={user.email}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Avatar name={user.fullName || user.email} size="sm" />
            <UserStatusBadge status={user.status} />
            <EmailVerificationBadge verified={user.isEmailVerified} />
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canReadOrders && user.orderCount > 0 ? (
              <Link
                href={`/orders?userId=${encodeURIComponent(user.id)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ShoppingBag
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                View in Orders
              </Link>
            ) : null}

            {canReadReviews ? (
              <Link
                href={`/reviews?userId=${encodeURIComponent(user.id)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className="size-4 text-brand"
                  aria-hidden="true"
                />
                View reviews
              </Link>
            ) : null}

            {canUpdate ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(true)}
                className="h-9 cursor-pointer"
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit profile
              </Button>
            ) : null}

            {canBlock ? (
              user.status === "active" ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setBlockOpen(true)}
                  className="h-9 cursor-pointer"
                >
                  <Ban className="size-4" aria-hidden="true" />
                  Block account
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setUnblockOpen(true)}
                  className="h-9 cursor-pointer border-success/40 text-success hover:bg-success-muted/40"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Unblock account
                </Button>
              )
            ) : null}
          </div>
        }
      />

      {/* Top Metrics Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Lifetime orders
            </span>
            <ShoppingBag className="size-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {user.orderCount}
          </p>
          <p className="mt-1.5 tabular-nums text-xs text-muted-foreground">
            {user.paidOrderCount} paid
            {user.lastOrderAt
              ? ` · Last ${formatDateTime(user.lastOrderAt)}`
              : " · No orders yet"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Paid spend (India)
            </span>
            <IndianRupee className="size-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatCurrency(user.totalSpent.INR, "INR")}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Non-cancelled paid INR orders
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Paid spend (USA)
            </span>
            <DollarSign className="size-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {formatCurrency(user.totalSpent.USD, "USD")}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Non-cancelled paid USD orders
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Active sessions &amp; addresses
            </span>
            <KeyRound
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 tabular-nums text-2xl font-semibold tracking-tight text-foreground">
            {user.activeSessionCount}
          </p>
          <p className="mt-1.5 tabular-nums text-xs text-muted-foreground">
            Active refresh session
            {user.activeSessionCount === 1 ? "" : "s"} · {user.addressCount}{" "}
            saved address{user.addressCount === 1 ? "" : "es"}
          </p>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeTab}
          onValueChange={(nextValue) =>
            setActiveTab(nextValue as UserDetailTab)
          }
        >
          <TabsList aria-label="Customer profile sections">
            <TabsTrigger value="overview">Overview &amp; Profile</TabsTrigger>
            <TabsTrigger value="orders">
              Order History ({user.orderCount})
            </TabsTrigger>
            <TabsTrigger value="addresses">
              Saved Addresses ({user.addressCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {!canUpdate && !canBlock ? (
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            <ShieldCheck className="size-3" aria-hidden="true" />
            Read-only access
          </Badge>
        ) : null}
      </div>

      {/* Tab: Overview */}
      {activeTab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Account & Security Details */}
          <Card className="lg:col-span-2">
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="size-4 text-brand" aria-hidden="true" />
                  Account &amp; contact profile
                </CardTitle>
                <CardDescription>
                  Passwordless OTP account details, contact numbers, and sign-in
                  timestamps.
                </CardDescription>
              </div>
              {canUpdate ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                  className="cursor-pointer"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Edit
                </Button>
              ) : null}
            </CardHeader>

            <CardContent className="p-0">
              <dl className="divide-y divide-border text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Full name
                  </dt>
                  <dd className="font-medium text-foreground">
                    {user.fullName || (
                      <span className="text-muted-foreground">Not set</span>
                    )}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Mail className="size-3.5" aria-hidden="true" />
                    Registered email
                  </dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-foreground">
                      {user.email}
                    </span>
                    <EmailVerificationBadge verified={user.isEmailVerified} />
                    <CopyButton
                      value={user.email}
                      ariaLabel="Copy customer email"
                      toastMessage="Email copied."
                    />
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Phone className="size-3.5" aria-hidden="true" />
                    Phone number
                  </dt>
                  <dd className="flex items-center gap-2">
                    {user.phone ? (
                      <>
                        <span className="tabular-nums font-medium text-foreground">
                          {user.phone}
                        </span>
                        <CopyButton
                          value={user.phone}
                          ariaLabel="Copy customer phone"
                          toastMessage="Phone number copied."
                        />
                      </>
                    ) : (
                      <span className="text-muted-foreground">Not provided</span>
                    )}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Account status
                  </dt>
                  <dd className="flex items-center gap-2">
                    <UserStatusBadge status={user.status} />
                    {user.status === "suspended" ? (
                      <span className="text-xs text-muted-foreground">
                        Sign-in &amp; checkout blocked
                      </span>
                    ) : null}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <KeyRound className="size-3.5" aria-hidden="true" />
                    Active sessions
                  </dt>
                  <dd className="tabular-nums text-xs font-medium text-foreground">
                    {user.activeSessionCount} active refresh token
                    {user.activeSessionCount === 1 ? "" : "s"}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    Last sign-in
                  </dt>
                  <dd className="tabular-nums text-xs font-medium text-foreground">
                    {user.lastLoginAt
                      ? formatDateTime(user.lastLoginAt)
                      : "Never signed in"}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Member since
                  </dt>
                  <dd className="tabular-nums text-xs text-muted-foreground">
                    {formatDateTime(user.createdAt, "—")}
                  </dd>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Last profile update
                  </dt>
                  <dd className="tabular-nums text-xs text-muted-foreground">
                    {formatDateTime(user.updatedAt, "—")}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Default Address + Quick Orders Preview */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="size-4 text-brand" aria-hidden="true" />
                    Primary address
                  </CardTitle>
                  <CardDescription>
                    Default saved storefront address.
                  </CardDescription>
                </div>
                {user.addressCount > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveTab("addresses")}
                    className="cursor-pointer text-xs"
                  >
                    All ({user.addressCount})
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent className="py-4">
                {defaultAddress ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <AddressLabelBadge label={defaultAddress.label} />
                      {defaultAddress.isDefault ? (
                        <Badge variant="brand">Default</Badge>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {defaultAddress.fullName}
                    </p>
                    <p className="leading-5 text-muted-foreground">
                      {[
                        defaultAddress.addressLine1,
                        defaultAddress.addressLine2,
                        defaultAddress.city,
                        defaultAddress.state,
                        defaultAddress.postalCode,
                        defaultAddress.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <p className="tabular-nums text-muted-foreground">
                      Phone: {defaultAddress.phone}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    This customer has not saved any delivery addresses yet.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard
                      className="size-4 text-brand"
                      aria-hidden="true"
                    />
                    Latest orders
                  </CardTitle>
                  <CardDescription>
                    Most recent storefront checkouts.
                  </CardDescription>
                </div>
                {user.orderCount > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveTab("orders")}
                    className="cursor-pointer text-xs"
                  >
                    View all
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent className="p-0">
                {user.recentOrders.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-muted-foreground">
                    No orders placed by this customer yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {user.recentOrders.slice(0, 5).map((order) => (
                      <li
                        key={order.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0 space-y-1">
                          {canReadOrders ? (
                            <Link
                              href={`/orders/${order.id}`}
                              className="inline-flex items-center gap-1 font-mono font-semibold text-foreground hover:text-brand hover:underline"
                            >
                              {order.orderNumber}
                              <ArrowUpRight
                                className="size-3"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : (
                            <span className="font-mono font-semibold text-foreground">
                              {order.orderNumber}
                            </span>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <OrderStatusBadge status={order.status} />
                            <span className="tabular-nums text-muted-foreground">
                              {order.totalUnits} unit
                              {order.totalUnits === 1 ? "" : "s"}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums font-semibold text-foreground">
                            {formatCurrency(
                              order.grandTotalAmount,
                              order.currency
                            )}
                          </p>
                          <p className="tabular-nums text-[0.68rem] text-muted-foreground">
                            {formatDateTime(order.createdAt, "—")}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Tab: Order History */}
      {activeTab === "orders" ? (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border py-3.5">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag
                  className="size-4 text-brand"
                  aria-hidden="true"
                />
                Order history
              </CardTitle>
              <CardDescription>
                {canReadOrders
                  ? "Live paginated order history with direct links into order fulfillment details."
                  : "Showing up to 10 most recent orders included in customer profile."}
              </CardDescription>
            </div>

            {canReadOrders ? (
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="Filter customer orders by status"
                  value={orderStatusFilter}
                  onChange={(event) => {
                    setOrderStatusFilter(
                      event.target.value as "" | OrderStatus
                    );
                    setOrderPage(1);
                  }}
                  className="h-8 w-auto min-w-[146px] text-xs"
                >
                  <option value="">All order statuses</option>
                  {ORDER_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {ORDER_STATUS_LABELS[status]}
                    </option>
                  ))}
                </Select>

                <Link
                  href={`/orders?userId=${encodeURIComponent(user.id)}`}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  Open in Orders
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </CardHeader>

          {!canReadOrders ? (
            <div className="border-b border-border bg-muted/25 px-5 py-2.5 text-xs text-muted-foreground">
              Full order search, pagination beyond 10 orders, and order detail
              pages require the{" "}
              <code className="font-mono text-[0.7rem] text-foreground">
                orders:read
              </code>{" "}
              permission.
            </div>
          ) : null}

          {canReadOrders ? (
            fullOrdersQuery.isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : fullOrdersQuery.isError ? (
              <div className="p-6">
                <ErrorState
                  title="Unable to load customer orders"
                  message={
                    fullOrdersQuery.error instanceof ApiError
                      ? fullOrdersQuery.error.message
                      : "Could not load order history."
                  }
                  onRetry={() => fullOrdersQuery.refetch()}
                />
              </div>
            ) : (fullOrdersQuery.data?.items.length ?? 0) === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<ShoppingBag className="size-5" aria-hidden="true" />}
                  title={
                    orderStatusFilter
                      ? "No orders match this status"
                      : "No orders placed yet"
                  }
                  description={
                    orderStatusFilter
                      ? "Reset the status filter to inspect all orders for this customer."
                      : "This customer has not placed any storefront orders yet."
                  }
                  action={
                    orderStatusFilter ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setOrderStatusFilter("")}
                        className="cursor-pointer"
                      >
                        Reset status filter
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border bg-muted/20 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="px-4 py-3">Order #</th>
                        <th className="px-3.5 py-3">Status</th>
                        <th className="px-3.5 py-3">Payment</th>
                        <th className="px-3.5 py-3">Items</th>
                        <th className="px-3.5 py-3">Total</th>
                        <th className="px-4 py-3 text-right">Placed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-sm">
                      {fullOrdersQuery.data!.items.map((ord) => (
                        <tr
                          key={ord.id}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <Link
                              href={`/orders/${ord.id}`}
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground hover:text-brand hover:underline"
                            >
                              {ord.orderNumber}
                              <ArrowUpRight
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </Link>
                          </td>
                          <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                            <OrderStatusBadge status={ord.status} />
                          </td>
                          <td className="px-3.5 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <PaymentStatusBadge status={ord.paymentStatus} />
                              <PaymentMethodBadge method={ord.paymentMethod} />
                            </div>
                          </td>
                          <td className="px-3.5 py-3.5 align-middle whitespace-nowrap tabular-nums text-xs text-muted-foreground">
                            {ord.itemCount} item{ord.itemCount === 1 ? "" : "s"}
                          </td>
                          <td className="px-3.5 py-3.5 align-middle whitespace-nowrap tabular-nums font-semibold text-foreground">
                            {formatCurrency(
                              ord.grandTotalAmount,
                              ord.currency
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap tabular-nums text-xs text-muted-foreground">
                            {formatDateTime(ord.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  page={fullOrdersQuery.data!.pagination.page}
                  limit={fullOrdersQuery.data!.pagination.limit}
                  totalItems={fullOrdersQuery.data!.pagination.totalItems}
                  totalPages={fullOrdersQuery.data!.pagination.totalPages}
                  itemLabelSingular="order"
                  itemLabelPlural="orders"
                  onPageChange={setOrderPage}
                  onLimitChange={(nextLimit) => {
                    setOrderLimit(nextLimit);
                    setOrderPage(1);
                  }}
                />
              </>
            )
          ) : user.recentOrders.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<ShoppingBag className="size-5" aria-hidden="true" />}
                title="No orders placed yet"
                description="This customer has not placed any storefront orders yet."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/20 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-3.5 py-3">Status</th>
                    <th className="px-3.5 py-3">Payment</th>
                    <th className="px-3.5 py-3">Items</th>
                    <th className="px-3.5 py-3">Total</th>
                    <th className="px-4 py-3 text-right">Placed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {user.recentOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-foreground">
                        {ord.orderNumber}
                      </td>
                      <td className="px-3.5 py-3.5">
                        <OrderStatusBadge status={ord.status} />
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PaymentStatusBadge status={ord.paymentStatus} />
                          <PaymentMethodBadge method={ord.paymentMethod} />
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5 tabular-nums text-xs text-muted-foreground">
                        {ord.itemCount} item{ord.itemCount === 1 ? "" : "s"} (
                        {ord.totalUnits} unit{ord.totalUnits === 1 ? "" : "s"})
                      </td>
                      <td className="px-3.5 py-3.5 tabular-nums font-semibold text-foreground">
                        {formatCurrency(ord.grandTotalAmount, ord.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-xs text-muted-foreground">
                        {formatDateTime(ord.createdAt, "—")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {/* Tab: Saved Addresses */}
      {activeTab === "addresses" ? (
        user.addresses.length === 0 ? (
          <Card className="p-6">
            <EmptyState
              icon={<MapPin className="size-5" aria-hidden="true" />}
              title="No saved addresses"
              description="Addresses saved during checkout or from the customer storefront profile will appear here."
            />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {user.addresses.map((address) => (
              <AddressCard key={address.id} address={address} />
            ))}
          </div>
        )
      ) : null}

      <EditUserProfileModal
        user={editOpen ? user : null}
        onClose={() => setEditOpen(false)}
      />

      <BlockUserModal
        user={blockOpen ? user : null}
        activeSessionCount={user.activeSessionCount}
        onClose={() => setBlockOpen(false)}
      />

      <UnblockUserModal
        user={unblockOpen ? user : null}
        onClose={() => setUnblockOpen(false)}
      />
    </div>
  );
}
