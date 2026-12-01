import type { PaginationMeta } from "@/types/api";

export const LEGAL_PAGE_STATUSES = ["draft", "published"] as const;
export type LegalPageStatus = (typeof LEGAL_PAGE_STATUSES)[number];

export type LegalPageSortBy =
  | "sortOrder"
  | "title"
  | "slug"
  | "status"
  | "publishedAt"
  | "createdAt"
  | "updatedAt";

export type LegalPageSortOrder = "asc" | "desc";

export interface LegalPageAdminAttribution {
  id: string;
  fullName: string | null;
  email: string | null;
}

export interface LegalPageListItem {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  excerpt: string;
  wordCount: number;
  characterCount: number;
  status: LegalPageStatus;
  isPublished: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  createdByAdmin: LegalPageAdminAttribution | null;
  updatedByAdmin: LegalPageAdminAttribution | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface LegalPageDetail extends LegalPageListItem {
  content: string;
}

export interface LegalPageSummaryStats {
  totalPages: number;
  publishedPages: number;
  draftPages: number;
  byStatus: Record<LegalPageStatus, number>;
}

export interface LegalPageSummaryData {
  summary: LegalPageSummaryStats;
}

export interface LegalPageListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: LegalPageStatus;
  sortBy?: LegalPageSortBy;
  sortOrder?: LegalPageSortOrder;
}

export interface LegalPageListData {
  legalPages: LegalPageListItem[];
  pagination: PaginationMeta;
}

export interface LegalPageItemData {
  legalPage: LegalPageDetail;
}

export interface CreateLegalPageInput {
  title: string;
  slug?: string | null;
  summary?: string | null;
  content?: string;
  status?: LegalPageStatus;
  sortOrder?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface UpdateLegalPageInput {
  title?: string;
  slug?: string;
  summary?: string | null;
  content?: string;
  status?: LegalPageStatus;
  sortOrder?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface ReorderLegalPagesItem {
  id: string;
  sortOrder: number;
}

export interface ReorderLegalPagesData {
  legalPages: LegalPageListItem[];
}

export interface DeleteLegalPageData {
  id: string;
  deleted: boolean;
}
