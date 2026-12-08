import {
  CircleHelp,
  FolderTree,
  GalleryHorizontalEnd,
  LayoutGrid,
  Package,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  TicketPercent,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { MODULE_ACCESS_RULES } from "@/lib/auth/rbac";
import type { AdminRole } from "@/types/api";
import type { PermissionKey } from "@/types/auth";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles?: readonly AdminRole[];
  anyPermissions?: readonly PermissionKey[];
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: readonly AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/",
        icon: LayoutGrid,
      },
    ],
  },
  {
    id: "catalog",
    label: "Catalog",
    items: [
      {
        label: "Categories",
        href: "/categories",
        icon: FolderTree,
        anyPermissions: MODULE_ACCESS_RULES.categories.anyPermissions,
      },
      {
        label: "Products",
        href: "/products",
        icon: Package,
        anyPermissions: MODULE_ACCESS_RULES.products.anyPermissions,
      },
      {
        label: "Banners",
        href: "/banners",
        icon: GalleryHorizontalEnd,
        anyPermissions: MODULE_ACCESS_RULES.banners.anyPermissions,
      },
      {
        label: "Coupons",
        href: "/coupons",
        icon: TicketPercent,
        anyPermissions: MODULE_ACCESS_RULES.coupons.anyPermissions,
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      {
        label: "Orders",
        href: "/orders",
        icon: ShoppingBag,
        anyPermissions: MODULE_ACCESS_RULES.orders.anyPermissions,
      },
      {
        label: "Shipping Setting",
        href: "/shipping",
        icon: Truck,
        anyPermissions: MODULE_ACCESS_RULES.shipping.anyPermissions,
      },
      {
        label: "Users",
        href: "/users",
        icon: Users,
        anyPermissions: MODULE_ACCESS_RULES.users.anyPermissions,
      },
      {
        label: "Reviews",
        href: "/reviews",
        icon: Star,
        anyPermissions: MODULE_ACCESS_RULES.reviews.anyPermissions,
      },
    ],
  },
  {
    id: "governance",
    label: "Governance",
    items: [
      {
        label: "Legal Pages",
        href: "/legal-pages",
        icon: Scale,
        anyPermissions: MODULE_ACCESS_RULES.legal.anyPermissions,
      },
      {
        label: "FAQs",
        href: "/faqs",
        icon: CircleHelp,
        anyPermissions: MODULE_ACCESS_RULES.faqs.anyPermissions,
      },
      {
        label: "Admin Management",
        href: "/admins",
        icon: ShieldCheck,
        allowedRoles: MODULE_ACCESS_RULES.admin_accounts.roles,
      },
    ],
  },
];

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export function getBreadcrumbsForPath(pathname: string): BreadcrumbSegment[] {
  if (pathname === "/" || pathname === "") {
    return [{ label: "Overview" }];
  }

  if (pathname === "/categories" || pathname.startsWith("/categories/")) {
    return [
      { label: "Catalog" },
      { label: "Categories", href: "/categories" },
    ];
  }

  if (pathname === "/products") {
    return [
      { label: "Catalog" },
      { label: "Products", href: "/products" },
    ];
  }

  if (pathname === "/products/new") {
    return [
      { label: "Catalog" },
      { label: "Products", href: "/products" },
      { label: "New product" },
    ];
  }

  if (pathname.startsWith("/products/")) {
    return [
      { label: "Catalog" },
      { label: "Products", href: "/products" },
      { label: "Product details" },
    ];
  }

  if (pathname === "/banners" || pathname.startsWith("/banners/")) {
    return [
      { label: "Catalog" },
      { label: "Banners", href: "/banners" },
    ];
  }

  if (pathname === "/coupons" || pathname.startsWith("/coupons/")) {
    return [
      { label: "Catalog" },
      { label: "Coupons", href: "/coupons" },
    ];
  }

  if (pathname === "/orders") {
    return [
      { label: "Operations" },
      { label: "Orders", href: "/orders" },
    ];
  }

  if (pathname.startsWith("/orders/")) {
    return [
      { label: "Operations" },
      { label: "Orders", href: "/orders" },
      { label: "Order details" },
    ];
  }

  if (pathname === "/shipping" || pathname.startsWith("/shipping/")) {
    return [
      { label: "Operations" },
      { label: "Shipping Setting", href: "/shipping" },
    ];
  }

  if (pathname === "/users") {
    return [
      { label: "Operations" },
      { label: "Users", href: "/users" },
    ];
  }

  if (pathname.startsWith("/users/")) {
    return [
      { label: "Operations" },
      { label: "Users", href: "/users" },
      { label: "User details" },
    ];
  }

  if (pathname === "/reviews" || pathname.startsWith("/reviews/")) {
    return [
      { label: "Operations" },
      { label: "Reviews", href: "/reviews" },
    ];
  }

  if (pathname === "/legal-pages") {
    return [
      { label: "Governance" },
      { label: "Legal Pages", href: "/legal-pages" },
    ];
  }

  if (pathname === "/legal-pages/new") {
    return [
      { label: "Governance" },
      { label: "Legal Pages", href: "/legal-pages" },
      { label: "New legal page" },
    ];
  }

  if (pathname.startsWith("/legal-pages/")) {
    return [
      { label: "Governance" },
      { label: "Legal Pages", href: "/legal-pages" },
      { label: "Edit legal page" },
    ];
  }

  if (pathname === "/faqs" || pathname.startsWith("/faqs/")) {
    return [
      { label: "Governance" },
      { label: "FAQs", href: "/faqs" },
    ];
  }

  if (pathname === "/admins" || pathname.startsWith("/admins/")) {
    return [
      { label: "Governance" },
      { label: "Admin Management", href: "/admins" },
    ];
  }

  const segments = pathname.split("/").filter(Boolean);
  return segments.map((segment) => ({
    label: segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " "),
  }));
}
