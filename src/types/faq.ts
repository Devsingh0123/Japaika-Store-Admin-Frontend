import type { PaginationMeta } from "@/types/api";

export const FAQ_STATUSES = ["draft", "published"] as const;
export type FaqStatus = (typeof FAQ_STATUSES)[number];

export type FaqSortBy =
  | "sortOrder"
  | "category"
  | "question"
  | "status"
  | "publishedAt"
  | "createdAt"
  | "updatedAt";

export type FaqSortOrder = "asc" | "desc";

export interface FaqAdminAttribution {
  id: string;
  fullName: string | null;
  email: string | null;
}

export interface FaqListItem {
  id: string;
  category: string | null;
  question: string;
  excerpt: string;
  characterCount: number;
  status: FaqStatus;
  isPublished: boolean;
  sortOrder: number;
  publishedAt: string | null;
  createdByAdmin: FaqAdminAttribution | null;
  updatedByAdmin: FaqAdminAttribution | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface FaqDetail extends FaqListItem {
  answer: string;
}

export interface FaqSummaryStats {
  totalFaqs: number;
  publishedFaqs: number;
  draftFaqs: number;
  uncategorizedFaqs: number;
  byStatus: Record<FaqStatus, number>;
  categories: string[];
}

export interface FaqSummaryData {
  summary: FaqSummaryStats;
}

export interface FaqListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: FaqStatus;
  category?: string;
  uncategorized?: boolean;
  sortBy?: FaqSortBy;
  sortOrder?: FaqSortOrder;
}

export interface FaqListData {
  faqs: FaqListItem[];
  pagination: PaginationMeta;
}

export interface FaqItemData {
  faq: FaqDetail;
}

export interface CreateFaqInput {
  category?: string | null;
  question: string;
  answer?: string;
  status?: FaqStatus;
  sortOrder?: number;
}

export interface UpdateFaqInput {
  category?: string | null;
  question?: string;
  answer?: string;
  status?: FaqStatus;
  sortOrder?: number;
}

export interface ReorderFaqsItem {
  id: string;
  sortOrder: number;
}

export interface ReorderFaqsData {
  faqs: FaqListItem[];
}

export interface DeleteFaqData {
  id: string;
  deleted: boolean;
}
