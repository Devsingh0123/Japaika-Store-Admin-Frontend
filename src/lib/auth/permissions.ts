import { PERMISSION_KEYS, type PermissionKey } from "@/types/auth";

export interface PermissionDescriptor {
  key: PermissionKey;
  label: string;
  description: string;
  requires: readonly PermissionKey[];
}

export interface PermissionModuleGroup {
  module: string;
  moduleLabel: string;
  permissions: readonly PermissionDescriptor[];
}

export const PERMISSION_SET: ReadonlySet<PermissionKey> = new Set(
  PERMISSION_KEYS
);

export const DEFAULT_PERMISSION_MODULES: readonly PermissionModuleGroup[] = [
  {
    module: "categories",
    moduleLabel: "Categories",
    permissions: [
      {
        key: "categories:read",
        label: "View Categories",
        description:
          "View category directory, hierarchy tree, and category details.",
        requires: [],
      },
      {
        key: "categories:create",
        label: "Create Categories",
        description: "Create new top-level categories and subcategories.",
        requires: ["categories:read"],
      },
      {
        key: "categories:update",
        label: "Edit Categories",
        description:
          "Update category details, display order, active state, and images.",
        requires: ["categories:read"],
      },
      {
        key: "categories:delete",
        label: "Delete Categories",
        description:
          "Soft-delete unused categories and remove their Cloudinary images.",
        requires: ["categories:read"],
      },
    ],
  },
  {
    module: "products",
    moduleLabel: "Products & Media",
    permissions: [
      {
        key: "products:read",
        label: "View Products",
        description:
          "View product listings, regional pricing, variants, media, and certificates.",
        requires: [],
      },
      {
        key: "products:create",
        label: "Create Products",
        description: "Create draft or active simple and variant products.",
        requires: ["products:read", "categories:read"],
      },
      {
        key: "products:update",
        label: "Edit Products",
        description:
          "Update product metadata, variants, regional pricing, and detail sections.",
        requires: ["products:read"],
      },
      {
        key: "products:publish",
        label: "Publish & Archive Products",
        description:
          "Change product status between draft, active, and archived.",
        requires: ["products:read"],
      },
      {
        key: "products:media:manage",
        label: "Manage Product Media & Certificates",
        description:
          "Upload, reorder, set primary image, and delete gallery media or certificates.",
        requires: ["products:read"],
      },
      {
        key: "products:delete",
        label: "Delete Products",
        description:
          "Soft-delete products and remove associated Cloudinary media assets.",
        requires: ["products:read"],
      },
    ],
  },
  {
    module: "inventory",
    moduleLabel: "Inventory & Stock",
    permissions: [
      {
        key: "inventory:update",
        label: "Update Variant Stock",
        description:
          "Adjust stock counts, low-stock thresholds, and variant availability.",
        requires: ["products:read"],
      },
    ],
  },
  {
    module: "banners",
    moduleLabel: "Homepage Banners",
    permissions: [
      {
        key: "banners:read",
        label: "View Banners",
        description:
          "View homepage hero and promotional banners and live schedule status.",
        requires: [],
      },
      {
        key: "banners:create",
        label: "Create Banners",
        description:
          "Create homepage banners with desktop and mobile images.",
        requires: ["banners:read"],
      },
      {
        key: "banners:update",
        label: "Edit & Reorder Banners",
        description:
          "Edit banner content, scheduling, display order, and active toggle.",
        requires: ["banners:read"],
      },
      {
        key: "banners:delete",
        label: "Delete Banners",
        description: "Soft-delete homepage banners and clean up banner images.",
        requires: ["banners:read"],
      },
    ],
  },
  {
    module: "coupons",
    moduleLabel: "Coupons & Promotions",
    permissions: [
      {
        key: "coupons:read",
        label: "View Coupons",
        description:
          "View promotional coupons, regional thresholds, and redemption counts.",
        requires: [],
      },
      {
        key: "coupons:create",
        label: "Create Coupons",
        description:
          "Create percentage discount coupons for INR and USD markets.",
        requires: ["coupons:read"],
      },
      {
        key: "coupons:update",
        label: "Edit Coupons",
        description:
          "Update coupon limits, thresholds, visibility, and active status.",
        requires: ["coupons:read"],
      },
      {
        key: "coupons:delete",
        label: "Delete Coupons",
        description: "Deactivate and soft-delete coupons.",
        requires: ["coupons:read"],
      },
    ],
  },
  {
    module: "shipping",
    moduleLabel: "Shipping Settings",
    permissions: [
      {
        key: "shipping:read",
        label: "View Shipping Settings",
        description:
          "View country-wise flat shipping rates, thresholds, and delivery windows.",
        requires: [],
      },
      {
        key: "shipping:update",
        label: "Edit Shipping Settings",
        description:
          "Update regional shipping rates, free-shipping thresholds, and active status.",
        requires: ["shipping:read"],
      },
    ],
  },
  {
    module: "orders",
    moduleLabel: "Orders & Fulfillment",
    permissions: [
      {
        key: "orders:read",
        label: "View Orders & KPIs",
        description:
          "View order summary KPIs, paginated order list, and full order details.",
        requires: [],
      },
      {
        key: "orders:invoice:read",
        label: "View & Download Invoices",
        description:
          "Inspect order GST/Export invoice JSON and download A4 PDF invoices.",
        requires: ["orders:read"],
      },
      {
        key: "orders:status:update",
        label: "Update Fulfillment Status",
        description:
          "Advance orders through confirmed, processing, packed, shipped, and delivered states.",
        requires: ["orders:read"],
      },
      {
        key: "orders:tracking:update",
        label: "Manage Shipment Tracking",
        description:
          "Add or update courier partner name, AWB number, and tracking URL.",
        requires: ["orders:read"],
      },
      {
        key: "orders:payment:update",
        label: "Manage & Sync Payments",
        description:
          "Update controlled payment statuses and reconcile payments via Razorpay API.",
        requires: ["orders:read"],
      },
      {
        key: "orders:cancel",
        label: "Cancel Orders",
        description:
          "Cancel eligible pre-shipment orders with atomic stock and coupon restoration.",
        requires: ["orders:read"],
      },
      {
        key: "orders:refund",
        label: "Issue Refunds",
        description:
          "Initiate live Razorpay refunds or record manual full and partial refunds.",
        requires: ["orders:read"],
      },
    ],
  },
  {
    module: "users",
    moduleLabel: "Customer Management",
    permissions: [
      {
        key: "users:read",
        label: "View Customers",
        description:
          "View customer accounts, summary metrics, saved addresses, order history, and active session counts.",
        requires: [],
      },
      {
        key: "users:update",
        label: "Edit Customers",
        description:
          "Update editable customer contact details such as full name and phone number.",
        requires: ["users:read"],
      },
      {
        key: "users:block",
        label: "Block & Unblock Customers",
        description:
          "Suspend or reactivate customer accounts and immediately revoke active sessions and pending OTPs.",
        requires: ["users:read"],
      },
    ],
  },
  {
    module: "legal",
    moduleLabel: "Legal Pages",
    permissions: [
      {
        key: "legal:read",
        label: "View Legal Pages",
        description:
          "View legal pages directory, summary counts, and page content.",
        requires: [],
      },
      {
        key: "legal:create",
        label: "Create Legal Pages",
        description:
          "Create new draft legal pages with custom titles, slugs, and rich-text content.",
        requires: ["legal:read"],
      },
      {
        key: "legal:update",
        label: "Edit Legal Pages",
        description:
          "Edit legal page title, slug, content, display order, and SEO metadata.",
        requires: ["legal:read"],
      },
      {
        key: "legal:publish",
        label: "Publish & Unpublish Legal Pages",
        description:
          "Publish draft legal pages to live status or revert published pages back to draft.",
        requires: ["legal:read"],
      },
      {
        key: "legal:delete",
        label: "Delete Legal Pages",
        description:
          "Soft-delete legal pages and free their slug for future reuse.",
        requires: ["legal:read"],
      },
    ],
  },
  {
    module: "faqs",
    moduleLabel: "FAQ Management",
    permissions: [
      {
        key: "faqs:read",
        label: "View FAQs",
        description:
          "View FAQs directory, summary counts, dynamic category labels, and full answers.",
        requires: [],
      },
      {
        key: "faqs:create",
        label: "Create FAQs",
        description:
          "Create new draft FAQs with custom questions, answers, and optional categories.",
        requires: ["faqs:read"],
      },
      {
        key: "faqs:update",
        label: "Edit & Reorder FAQs",
        description:
          "Edit FAQ questions, answers, optional categories, and display ordering.",
        requires: ["faqs:read"],
      },
      {
        key: "faqs:publish",
        label: "Publish & Unpublish FAQs",
        description:
          "Publish draft FAQs to live status or revert published FAQs back to draft.",
        requires: ["faqs:read"],
      },
      {
        key: "faqs:delete",
        label: "Delete FAQs",
        description:
          "Soft-delete FAQs cleanly from active management views.",
        requires: ["faqs:read"],
      },
    ],
  },
  {
    module: "reviews",
    moduleLabel: "Reviews & Ratings",
    permissions: [
      {
        key: "reviews:read",
        label: "View Reviews & Rating Summaries",
        description:
          "View review moderation KPIs, rating breakdowns, customer reviews, and moderation notes.",
        requires: [],
      },
      {
        key: "reviews:create",
        label: "Add Admin Reviews",
        description:
          "Add genuine customer feedback reviews for products manually from admin.",
        requires: ["reviews:read", "products:read"],
      },
      {
        key: "reviews:update",
        label: "Edit Admin Reviews",
        description:
          "Edit admin-added reviews while keeping customer-submitted review content immutable.",
        requires: ["reviews:read"],
      },
      {
        key: "reviews:moderate",
        label: "Moderate Reviews",
        description:
          "Approve, reject, or return customer and admin reviews to pending with moderation notes.",
        requires: ["reviews:read"],
      },
      {
        key: "reviews:delete",
        label: "Delete Reviews",
        description:
          "Soft-delete reviews from moderation queues and clean up uploaded review images.",
        requires: ["reviews:read"],
      },
    ],
  },
] as const;

export const PERMISSION_PRESETS: readonly {
  id: string;
  label: string;
  keys: readonly PermissionKey[];
}[] = [
  {
    id: "read_only",
    label: "Read-only across all modules",
    keys: [
      "categories:read",
      "products:read",
      "banners:read",
      "coupons:read",
      "shipping:read",
      "orders:read",
      "orders:invoice:read",
      "users:read",
      "legal:read",
      "faqs:read",
      "reviews:read",
    ],
  },
  {
    id: "catalog",
    label: "Catalog & Promotions",
    keys: [
      "categories:read",
      "categories:create",
      "categories:update",
      "categories:delete",
      "products:read",
      "products:create",
      "products:update",
      "products:publish",
      "products:media:manage",
      "products:delete",
      "inventory:update",
      "banners:read",
      "banners:create",
      "banners:update",
      "banners:delete",
      "coupons:read",
      "coupons:create",
      "coupons:update",
      "coupons:delete",
    ],
  },
  {
    id: "operations",
    label: "Orders, Inventory & Shipping",
    keys: [
      "products:read",
      "inventory:update",
      "shipping:read",
      "shipping:update",
      "orders:read",
      "orders:invoice:read",
      "orders:status:update",
      "orders:tracking:update",
      "orders:payment:update",
      "orders:cancel",
      "orders:refund",
    ],
  },
  {
    id: "customer_support",
    label: "Customer Support",
    keys: [
      "users:read",
      "users:update",
      "users:block",
      "orders:read",
      "orders:invoice:read",
      "reviews:read",
      "reviews:moderate",
    ],
  },
  {
    id: "legal_content",
    label: "Content & Legal Pages",
    keys: [
      "legal:read",
      "legal:create",
      "legal:update",
      "legal:publish",
      "legal:delete",
    ],
  },
  {
    id: "faq_management",
    label: "FAQ Management",
    keys: [
      "faqs:read",
      "faqs:create",
      "faqs:update",
      "faqs:publish",
      "faqs:delete",
    ],
  },
  {
    id: "review_management",
    label: "Ratings & Reviews",
    keys: [
      "products:read",
      "reviews:read",
      "reviews:create",
      "reviews:update",
      "reviews:moderate",
      "reviews:delete",
    ],
  },
];

function buildDependencyLookup(
  modules: readonly PermissionModuleGroup[]
): {
  requiresMap: Map<PermissionKey, readonly PermissionKey[]>;
  dependentsMap: Map<PermissionKey, PermissionKey[]>;
} {
  const requiresMap = new Map<PermissionKey, readonly PermissionKey[]>();
  const dependentsMap = new Map<PermissionKey, PermissionKey[]>();

  for (const mod of modules) {
    for (const perm of mod.permissions) {
      requiresMap.set(perm.key, perm.requires);
      for (const reqKey of perm.requires) {
        const list = dependentsMap.get(reqKey) ?? [];
        if (!list.includes(perm.key)) {
          list.push(perm.key);
        }
        dependentsMap.set(reqKey, list);
      }
    }
  }

  return { requiresMap, dependentsMap };
}

/**
 * Toggles a single permission while automatically enforcing `requires` links:
 * - Checking a permission also grants its transitive `requires` prerequisites.
 * - Unchecking a prerequisite also removes permissions that depend on it.
 */
export function togglePermissionWithDependencies(
  current: readonly PermissionKey[],
  targetKey: PermissionKey,
  checked: boolean,
  modules: readonly PermissionModuleGroup[] = DEFAULT_PERMISSION_MODULES
): PermissionKey[] {
  const { requiresMap, dependentsMap } = buildDependencyLookup(modules);
  const next = new Set<PermissionKey>(current);

  if (checked) {
    const queue: PermissionKey[] = [targetKey];
    while (queue.length > 0) {
      const key = queue.shift()!;
      if (!next.has(key)) {
        next.add(key);
      }
      for (const dep of requiresMap.get(key) ?? []) {
        if (!next.has(dep)) {
          queue.push(dep);
        }
      }
    }
  } else {
    const queue: PermissionKey[] = [targetKey];
    while (queue.length > 0) {
      const key = queue.shift()!;
      next.delete(key);
      for (const dependent of dependentsMap.get(key) ?? []) {
        if (next.has(dependent)) {
          queue.push(dependent);
        }
      }
    }
  }

  return Array.from(next).sort();
}
