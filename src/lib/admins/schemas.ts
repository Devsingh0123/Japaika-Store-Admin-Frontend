import { z } from "zod";
import type { AdminSortBy, AdminSortOrder } from "@/types/admin";
import type { AdminAccountStatus } from "@/types/api";
import { PERMISSION_KEYS } from "@/types/auth";

export const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export const PASSWORD_REQUIREMENTS_HINT =
  "At least 8 characters with 1 uppercase letter, 1 lowercase letter, and 1 number.";

const permissionKeyEnum = z.enum(PERMISSION_KEYS);

export const ADMIN_STATUS_OPTIONS: readonly AdminAccountStatus[] = [
  "active",
  "suspended",
];

export const ADMIN_STATUS_LABELS: Record<AdminAccountStatus, string> = {
  active: "Active",
  suspended: "Suspended",
};

export type AdminSortPresetKey =
  | "newest"
  | "recently_active"
  | "name_asc"
  | "role_asc";

export const ADMIN_SORT_PRESETS: Record<
  AdminSortPresetKey,
  { label: string; sortBy: AdminSortBy; sortOrder: AdminSortOrder }
> = {
  newest: { label: "Newest accounts", sortBy: "createdAt", sortOrder: "desc" },
  recently_active: {
    label: "Recent login",
    sortBy: "lastLoginAt",
    sortOrder: "desc",
  },
  name_asc: { label: "Name (A–Z)", sortBy: "fullName", sortOrder: "asc" },
  role_asc: { label: "Role privilege", sortBy: "role", sortOrder: "asc" },
};

export const createAdminFormSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .max(255, "Email must not exceed 255 characters.")
      .email("Please enter a valid email address."),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must not exceed 120 characters."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must not exceed 128 characters.")
      .regex(PASSWORD_COMPLEXITY_REGEX, PASSWORD_REQUIREMENTS_HINT),
    confirmPassword: z.string().min(1, "Please confirm the password."),
    role: z.enum(["super_admin", "admin", "employee"]),
    status: z.enum(["active", "suspended"]),
    permissions: z.array(permissionKeyEnum),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type CreateAdminFormValues = z.infer<typeof createAdminFormSchema>;

export const updateAdminFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must not exceed 120 characters."),
  role: z.enum(["super_admin", "admin", "employee"]),
  permissions: z.array(permissionKeyEnum),
});

export type UpdateAdminFormValues = z.infer<typeof updateAdminFormSchema>;

export const resetAdminPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must not exceed 128 characters.")
      .regex(PASSWORD_COMPLEXITY_REGEX, PASSWORD_REQUIREMENTS_HINT),
    confirmPassword: z.string().min(1, "Please confirm the new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ResetAdminPasswordFormValues = z.infer<
  typeof resetAdminPasswordSchema
>;
