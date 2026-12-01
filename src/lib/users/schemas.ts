import { z } from "zod";
import type {
  CustomerAccountStatus,
  CustomerAddressLabel,
  CustomerSortBy,
  CustomerSortOrder,
  UpdateCustomerProfileInput,
} from "@/types/user";

export const CUSTOMER_STATUS_OPTIONS: readonly CustomerAccountStatus[] = [
  "active",
  "suspended",
];

export const CUSTOMER_STATUS_LABELS: Record<CustomerAccountStatus, string> = {
  active: "Active",
  suspended: "Blocked",
};

export const CUSTOMER_ADDRESS_LABEL_TEXT: Record<CustomerAddressLabel, string> = {
  home: "Home",
  work: "Work",
  other: "Other",
};

export type CustomerSortPresetKey =
  | "newest"
  | "recently_active"
  | "name_asc"
  | "email_asc"
  | "recently_updated";

export const CUSTOMER_SORT_PRESETS: Record<
  CustomerSortPresetKey,
  { label: string; sortBy: CustomerSortBy; sortOrder: CustomerSortOrder }
> = {
  newest: { label: "Newest joined", sortBy: "createdAt", sortOrder: "desc" },
  recently_active: {
    label: "Recent sign-in",
    sortBy: "lastLoginAt",
    sortOrder: "desc",
  },
  name_asc: { label: "Name (A–Z)", sortBy: "fullName", sortOrder: "asc" },
  email_asc: { label: "Email (A–Z)", sortBy: "email", sortOrder: "asc" },
  recently_updated: {
    label: "Recently updated",
    sortBy: "updatedAt",
    sortOrder: "desc",
  },
};

export const BLOCK_REASON_PRESETS: readonly string[] = [
  "Suspected fraudulent activity",
  "Repeated chargeback or payment dispute abuse",
  "Account takeover / unauthorized access hold",
  "Store policy violation",
];

export function isValidCustomerPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (trimmed.length === 0 || trimmed.length > 20) {
    return false;
  }
  const digitsOnly = trimmed.replace(/[\s\-()]/g, "");
  return /^\+?[1-9]\d{9,14}$/.test(digitsOnly);
}

export const updateCustomerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .max(120, "Full name must not exceed 120 characters."),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number must not exceed 20 characters.")
    .refine(
      (val) => val === "" || isValidCustomerPhone(val),
      "Enter 10 to 15 digits with optional + country code (no leading 0)."
    ),
});

export type UpdateCustomerProfileFormValues = z.infer<
  typeof updateCustomerProfileSchema
>;

export function buildUpdateCustomerProfilePayload(
  values: UpdateCustomerProfileFormValues,
  initial: { fullName: string | null; phone: string | null }
): UpdateCustomerProfileInput | null {
  const nextFullName = values.fullName.trim() || null;
  const nextPhone = values.phone.trim() || null;

  const payload: UpdateCustomerProfileInput = {};
  if (nextFullName !== (initial.fullName ?? null)) {
    payload.fullName = nextFullName;
  }
  if (nextPhone !== (initial.phone ?? null)) {
    payload.phone = nextPhone;
  }

  return Object.keys(payload).length > 0 ? payload : null;
}

export const blockCustomerSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Block reason must be at least 3 characters.")
    .max(255, "Block reason must not exceed 255 characters."),
});

export type BlockCustomerFormValues = z.infer<typeof blockCustomerSchema>;

export const unblockCustomerSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(255, "Unblock reason must not exceed 255 characters."),
});

export type UnblockCustomerFormValues = z.infer<typeof unblockCustomerSchema>;
