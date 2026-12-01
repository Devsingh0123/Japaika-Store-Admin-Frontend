import type { PaginationMeta } from "@/types/api";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/order";
import type { PricingCurrency } from "@/types/product";

export const CUSTOMER_ACCOUNT_STATUSES = ["active", "suspended"] as const;
export type CustomerAccountStatus = (typeof CUSTOMER_ACCOUNT_STATUSES)[number];

export const CUSTOMER_ADDRESS_LABELS = ["home", "work", "other"] as const;
export type CustomerAddressLabel = (typeof CUSTOMER_ADDRESS_LABELS)[number];

export type CustomerSortBy =
  | "createdAt"
  | "updatedAt"
  | "lastLoginAt"
  | "fullName"
  | "email";

export type CustomerSortOrder = "asc" | "desc";

export interface CustomerTotalSpent {
  INR: string;
  USD: string;
}

export interface CustomerListItem {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  isEmailVerified: boolean;
  status: CustomerAccountStatus;
  isBlocked: boolean;
  lastLoginAt: string | null;
  orderCount: number;
  paidOrderCount: number;
  totalSpent: CustomerTotalSpent;
  lastOrderAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CustomerAddress {
  id: string;
  label: CustomerAddressLabel;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CustomerRecentOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  currency: PricingCurrency;
  grandTotalAmount: string;
  itemCount: number;
  totalUnits: number;
  createdAt: string | null;
}

export interface CustomerDetail extends CustomerListItem {
  activeSessionCount: number;
  addressCount: number;
  addresses: CustomerAddress[];
  recentOrders: CustomerRecentOrder[];
}

export interface CustomerSummaryStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  usersWithOrders: number;
  byStatus: Record<CustomerAccountStatus, number>;
}

export interface CustomerSummaryQuery {
  dateFrom?: string;
  dateTo?: string;
}

export interface CustomerSummaryData {
  summary: CustomerSummaryStats;
}

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: CustomerAccountStatus;
  isEmailVerified?: boolean;
  hasOrders?: boolean;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: CustomerSortBy;
  sortOrder?: CustomerSortOrder;
}

export interface CustomerListData {
  users: CustomerListItem[];
  pagination: PaginationMeta;
}

export interface CustomerItemData {
  user: CustomerDetail;
}

export interface UpdateCustomerProfileInput {
  fullName?: string | null;
  phone?: string | null;
}

export interface BlockCustomerInput {
  reason: string;
}

export interface BlockCustomerResultData {
  user: CustomerDetail;
  revokedSessionsCount: number;
  invalidatedOtpsCount: number;
}

export interface UnblockCustomerInput {
  reason?: string | null;
}

export interface UnblockCustomerResultData {
  user: CustomerDetail;
}
