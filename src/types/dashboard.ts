import type { OrderStatus } from "@/types/order";
import type { PricingCountry, PricingCurrency } from "@/types/product";

export type DashboardPreset = "7d" | "30d" | "90d" | "this_month" | "all";
export type DashboardGranularity = "day" | "month";

export interface DashboardQuery {
  preset?: DashboardPreset;
  dateFrom?: string;
  dateTo?: string;
  country?: PricingCountry;
  limit?: number;
}

export interface DashboardPeriodMeta {
  preset: string;
  dateFrom: string | null;
  dateTo: string | null;
  country: PricingCountry | null;
  granularity: DashboardGranularity;
  timezone: string;
}

export interface DashboardAccessFlags {
  orders: boolean;
  products: boolean;
  users: boolean;
}

export interface CurrencyRevenueMetrics {
  netRevenue: string;
}

export interface DashboardOrderKpis {
  totalOrdersInPeriod: number;
}

export interface DashboardTrendBucketCurrency {
  netRevenue: string;
}

export interface DashboardTrendPoint {
  date: string;
  INR: DashboardTrendBucketCurrency;
  USD: DashboardTrendBucketCurrency;
}

export interface DashboardBestSellingProduct {
  rank: number;
  productId: string | null;
  name: string;
  slug: string | null;
  primaryImageUrl: string | null;
  unitsSold: number;
  revenue: Record<PricingCurrency, string>;
}

export interface DashboardRecentOrderCustomer {
  id: string;
  email: string;
  fullName: string | null;
}

export interface DashboardRecentOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  country: PricingCountry;
  currency: PricingCurrency;
  grandTotalAmount: string;
  customer: DashboardRecentOrderCustomer | null;
  createdAt: string | null;
}

export interface DashboardOrderQueues {
  recentOrders: DashboardRecentOrder[];
}

export interface DashboardOrdersSlice {
  kpis: DashboardOrderKpis;
  revenue: Record<PricingCurrency, CurrencyRevenueMetrics>;
  statusBreakdown: Record<OrderStatus, number>;
  trends: DashboardTrendPoint[];
  bestSellingProducts: DashboardBestSellingProduct[];
  queues: DashboardOrderQueues;
}

export interface DashboardInventorySummary {
  activeProducts: number;
  draftProducts: number;
  archivedProducts: number;
}

export interface DashboardInventorySlice {
  summary: DashboardInventorySummary;
}

export interface DashboardCustomersSlice {
  totalUsers: number;
}

export interface DashboardOverviewData {
  period: DashboardPeriodMeta;
  access: DashboardAccessFlags;
  orders: DashboardOrdersSlice | null;
  inventory: DashboardInventorySlice | null;
  customers: DashboardCustomersSlice | null;
}
