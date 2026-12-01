"use client";

import {
  BadgeCheck,
  Briefcase,
  Home,
  MailWarning,
  MapPin,
} from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  CUSTOMER_ADDRESS_LABEL_TEXT,
  CUSTOMER_STATUS_LABELS,
} from "@/lib/users/schemas";
import type {
  CustomerAccountStatus,
  CustomerAddressLabel,
} from "@/types/user";

export function UserStatusBadge({ status }: { status: CustomerAccountStatus }) {
  return status === "active" ? (
    <StatusBadge label={CUSTOMER_STATUS_LABELS.active} tone="success" />
  ) : (
    <StatusBadge label={CUSTOMER_STATUS_LABELS.suspended} tone="destructive" />
  );
}

export function EmailVerificationBadge({
  verified,
}: {
  verified: boolean;
}) {
  return verified ? (
    <Badge variant="success" className="gap-1">
      <BadgeCheck className="size-3" aria-hidden="true" />
      Verified
    </Badge>
  ) : (
    <Badge variant="warning" className="gap-1">
      <MailWarning className="size-3" aria-hidden="true" />
      Unverified
    </Badge>
  );
}

export function AddressLabelBadge({
  label,
}: {
  label: CustomerAddressLabel;
}) {
  const Icon =
    label === "home" ? Home : label === "work" ? Briefcase : MapPin;

  return (
    <Badge variant="secondary" className="gap-1">
      <Icon className="size-3 text-muted-foreground" aria-hidden="true" />
      {CUSTOMER_ADDRESS_LABEL_TEXT[label] ?? label}
    </Badge>
  );
}
