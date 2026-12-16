"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  FolderTree,
  Package,
  Shield,
  ShieldCheck,
  ShieldOff,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { DEFAULT_PERMISSION_MODULES } from "@/lib/auth/permissions";
import {
  ADMIN_ROLE_DESCRIPTIONS,
  ADMIN_ROLE_LABELS,
  canAccessModule,
  type AdminModuleKey,
} from "@/lib/auth/rbac";
import { formatDateTime } from "@/lib/format";
import { PERMISSION_KEYS } from "@/types/auth";

const ACCESS_DIRECTORY: readonly {
  id: string;
  key: AdminModuleKey;
  label: string;
  description: string;
  href?: string;
}[] = [
  {
    id: "categories",
    key: "categories",
    label: "Categories & Subcategories",
    description:
      "Organize 2-level catalog hierarchy, imagery, visibility, and SEO metadata.",
    href: "/categories",
  },
  {
    id: "products",
    key: "products",
    label: "Products & Variants",
    description:
      "Manage simple and variant products, regional INR/USD pricing, media, certificates, and detail sections.",
    href: "/products",
  },
  {
    id: "inventory",
    key: "inventory",
    label: "Inventory & Stock Controls",
    description:
      "Adjust SKU stock levels, low-stock thresholds, and per-variant availability.",
    href: "/products",
  },
  {
    id: "banners",
    key: "banners",
    label: "Banners & Hero Slides",
    description:
      "Curate homepage hero and promotional banners, desktop/mobile artwork, CTA links, order, and schedules.",
    href: "/banners",
  },
  {
    id: "coupons",
    key: "coupons",
    label: "Coupons & Promotions",
    description:
      "Configure percentage discounts, INR/USD cart thresholds, caps, visibility, and usage limits.",
    href: "/coupons",
  },
  {
    id: "orders",
    key: "orders",
    label: "Orders & Fulfillment",
    description:
      "Review orders, advance fulfillment states, attach courier AWB tracking, and manage cancellations.",
    href: "/orders",
  },
  {
    id: "invoices",
    key: "invoices",
    label: "Tax & Export Invoices",
    description:
      "Preview server-computed GST / Export invoices and download official A4 PDF documents.",
    href: "/orders",
  },
  {
    id: "payments",
    key: "payments",
    label: "Payments & Refunds",
    description:
      "Reconcile Razorpay transactions and execute automated or manual refunds.",
    href: "/orders",
  },
  {
    id: "shipping",
    key: "shipping",
    label: "Shipping Settings",
    description:
      "Configure India (INR) and USA (USD) flat shipping rates, free-shipping thresholds, and delivery windows.",
    href: "/shipping",
  },
  {
    id: "users",
    key: "users",
    label: "Users & Customer Accounts",
    description:
      "Inspect customer profiles, saved delivery addresses, multi-currency order history, and account block status.",
    href: "/users",
  },
  {
    id: "reviews",
    key: "reviews",
    label: "Ratings & Reviews",
    description:
      "Moderate customer product reviews, inspect uploaded photos, view star distributions, and manage admin-added feedback.",
    href: "/reviews",
  },
  {
    id: "legal",
    key: "legal",
    label: "Legal & Policy Pages",
    description:
      "Author, format, preview, reorder, and publish storefront legal and compliance documents.",
    href: "/legal-pages",
  },
  {
    id: "faqs",
    key: "faqs",
    label: "FAQs & Help Center",
    description:
      "Organize customer questions by topic, format rich-text answers, reorder items, and manage publish state.",
    href: "/faqs",
  },
  {
    id: "admin_accounts",
    key: "admin_accounts",
    label: "Admin Management & Permissions",
    description:
      "Create and manage Super Admin, Admin, and Employee accounts, explicit permissions, sessions, and resets.",
    href: "/admins",
  },
];

export function AuthenticatedPortalHome() {
  const { admin, isSuperAdmin, hasPermission } = useAuth();

  if (!admin) {
    return null;
  }

  const assignedPermissions = Array.isArray(admin.permissions)
    ? admin.permissions
    : [];
  const roleLabel = ADMIN_ROLE_LABELS[admin.role] ?? admin.role;
  const roleDescription =
    ADMIN_ROLE_DESCRIPTIONS[admin.role] ??
    "Access reflects your assigned portal permissions.";

  const canBrowseProducts = hasPermission("products:read");
  const canBrowseCategories = hasPermission("categories:read");
  const canBrowseOrders = hasPermission("orders:read");
  const canBrowseUsers = hasPermission("users:read");
  const canBrowseReviews = hasPermission("reviews:read");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${admin.fullName}`}
        description={roleDescription}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="brand">
              <Shield className="size-3 text-brand" aria-hidden="true" />
              {roleLabel}
            </Badge>
            <Badge variant="muted" className="tabular-nums">
              {isSuperAdmin
                ? `All ${PERMISSION_KEYS.length} permissions`
                : `${assignedPermissions.length} / ${PERMISSION_KEYS.length} permissions`}
            </Badge>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canBrowseCategories ? (
              <Link
                href="/categories"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <FolderTree
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Categories
              </Link>
            ) : null}
            {canBrowseOrders ? (
              <Link
                href="/orders"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ShoppingBag
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Orders
              </Link>
            ) : null}
            {canBrowseUsers ? (
              <Link
                href="/users"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Users
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Users
              </Link>
            ) : null}
            {canBrowseReviews ? (
              <Link
                href="/reviews"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className="size-4 text-brand"
                  aria-hidden="true"
                />
                Reviews
              </Link>
            ) : null}
            {canBrowseProducts ? (
              <Link
                href="/products"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-xs)] transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Package className="size-4" aria-hidden="true" />
                Open products
              </Link>
            ) : null}
          </div>
        }
      />

      {/* Active Session Strip */}
      <Card>
        <CardHeader className="py-3.5">
          <div>
            <CardTitle>Active administrator session</CardTitle>
            <CardDescription>
              Authenticated via isolated HttpOnly cookies with explicit
              permission enforcement on admin-backend.
            </CardDescription>
          </div>
          <StatusBadge label="Active" tone="success" />
        </CardHeader>

        <CardContent className="p-0">
          <dl className="grid divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
            <div className="space-y-1 px-5 py-4 sm:border-r sm:border-border">
              <dt className="text-xs text-muted-foreground">Account email</dt>
              <dd className="truncate text-sm font-medium text-foreground">
                {admin.email}
              </dd>
            </div>

            <div className="space-y-1 px-5 py-4 lg:border-r lg:border-border">
              <dt className="text-xs text-muted-foreground">Assigned role</dt>
              <dd className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span>{roleLabel}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  ({admin.role})
                </span>
              </dd>
            </div>

            <div className="space-y-1 px-5 py-4 sm:border-t sm:border-r sm:border-border lg:border-t-0">
              <dt className="text-xs text-muted-foreground">
                Permission scope
              </dt>
              <dd className="tabular-nums text-sm font-medium text-foreground">
                {isSuperAdmin
                  ? "Unrestricted (Super Admin)"
                  : `${assignedPermissions.length} explicit permission${
                      assignedPermissions.length === 1 ? "" : "s"
                    }`}
              </dd>
            </div>

            <div className="space-y-1 px-5 py-4 sm:border-t sm:border-border lg:border-t-0">
              <dt className="text-xs text-muted-foreground">Last sign-in</dt>
              <dd className="tabular-nums text-sm font-medium text-foreground">
                {formatDateTime(admin.lastLoginAt)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Operations Directory & Explicit Permission Access */}
      <Card>
        <CardHeader className="py-3.5">
          <div>
            <CardTitle>Workspace modules &amp; granted access</CardTitle>
            <CardDescription>
              {isSuperAdmin
                ? "Super Admin has unrestricted access across every module and Admin Management."
                : "Access reflects the explicit permissions granted to your account by a Super Admin."}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <ul className="divide-y divide-border sm:grid sm:grid-cols-2 sm:divide-y-0">
            {ACCESS_DIRECTORY.map((item) => {
              const permitted = canAccessModule(admin, item.key);

              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0 sm:odd:border-r"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.href && permitted ? (
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {item.label}
                          <ArrowUpRight
                            className="size-3.5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </Link>
                      ) : (
                        <span className="text-sm font-medium text-foreground">
                          {item.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>

                  {permitted ? (
                    <Badge variant="success" className="mt-0.5 shrink-0">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      Permitted
                    </Badge>
                  ) : (
                    <Badge variant="muted" className="mt-0.5 shrink-0">
                      <ShieldOff className="size-3" aria-hidden="true" />
                      Restricted
                    </Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {/* Explicit Granted Permissions Breakdown for Admin & Employee */}
      {!isSuperAdmin ? (
        <Card>
          <CardHeader className="py-3.5">
            <div>
              <CardTitle>Your assigned permissions</CardTitle>
              <CardDescription>
                Contact a Super Admin if you require additional permissions.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="py-4">
            {assignedPermissions.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No module permissions are currently assigned to this account.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DEFAULT_PERMISSION_MODULES.map((mod) => {
                  const granted = mod.permissions.filter((p) =>
                    assignedPermissions.includes(p.key)
                  );
                  if (granted.length === 0) return null;

                  return (
                    <div
                      key={mod.module}
                      className="space-y-2 rounded-lg border border-border bg-muted/20 p-3"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {mod.moduleLabel}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {granted.map((perm) => (
                          <Badge
                            key={perm.key}
                            variant="outline"
                            className="text-[0.68rem]"
                          >
                            {perm.label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
