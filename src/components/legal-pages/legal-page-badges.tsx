"use client";

import { StatusBadge } from "@/components/common/status-badge";
import { LEGAL_PAGE_STATUS_LABELS } from "@/lib/legal-pages/schemas";
import type { LegalPageStatus } from "@/types/legal-page";

export function LegalPageStatusBadge({
  status,
}: {
  status: LegalPageStatus;
}) {
  return status === "published" ? (
    <StatusBadge label={LEGAL_PAGE_STATUS_LABELS.published} tone="success" />
  ) : (
    <StatusBadge label={LEGAL_PAGE_STATUS_LABELS.draft} tone="warning" />
  );
}
