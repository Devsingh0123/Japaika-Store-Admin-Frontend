import type { PricingCurrency } from "@/types/product";

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
}

export function formatDateTime(
  isoString: string | null | undefined,
  fallback = "First session"
): string {
  if (!isoString) {
    return fallback;
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

const CURRENCY_LOCALES: Record<PricingCurrency, string> = {
  INR: "en-IN",
  USD: "en-US",
};

export function formatCurrency(
  value: string | number | null | undefined,
  currency: PricingCurrency = "INR"
): string {
  const numeric =
    value === null || value === undefined || value === "" ? 0 : Number(value);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;

  return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(safeValue) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safeValue);
}

export function formatPriceRange(
  minPrice: string | number,
  maxPrice: string | number,
  currency: PricingCurrency
): string {
  const min = Number(minPrice);
  const max = Number(maxPrice);

  if (!Number.isFinite(min) && !Number.isFinite(max)) {
    return formatCurrency(0, currency);
  }

  if (min === max) {
    return formatCurrency(min, currency);
  }

  return `${formatCurrency(min, currency)} – ${formatCurrency(max, currency)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function toDateTimeLocalValue(
  isoString: string | null | undefined
): string {
  if (!isoString) {
    return "";
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) {
    return null;
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

export function getInitials(
  name: string | null | undefined,
  fallback = "NA"
): string {
  if (!name) {
    return fallback;
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return fallback;
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function toUtcDateBoundaryIso(
  dateStr: string,
  boundary: "start" | "end"
): string | undefined {
  if (!dateStr) {
    return undefined;
  }
  return boundary === "start"
    ? `${dateStr}T00:00:00.000Z`
    : `${dateStr}T23:59:59.999Z`;
}

export function slugifyText(input: string, maxLength?: number): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (typeof maxLength === "number" && maxLength > 0 && slug.length > maxLength) {
    return slug.slice(0, maxLength).replace(/-+$/g, "");
  }

  return slug;
}
