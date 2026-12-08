import type { AdminAccountStatus, AdminRole } from "@/types/api";

export const PERMISSION_KEYS = [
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
  "shipping:read",
  "shipping:update",
  "orders:read",
  "orders:invoice:read",
  "orders:status:update",
  "orders:tracking:update",
  "orders:payment:update",
  "orders:cancel",
  "orders:refund",
  "users:read",
  "users:update",
  "users:block",
  "legal:read",
  "legal:create",
  "legal:update",
  "legal:publish",
  "legal:delete",
  "faqs:read",
  "faqs:create",
  "faqs:update",
  "faqs:publish",
  "faqs:delete",
  "reviews:read",
  "reviews:create",
  "reviews:update",
  "reviews:moderate",
  "reviews:delete",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  status: AdminAccountStatus;
  permissions: PermissionKey[];
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminAuthData {
  admin: AdminUser;
}

export interface LoginRequestPayload {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export type AuthStatus =
  | "idle"
  | "loading"
  | "authenticated"
  | "unauthenticated";
