import type { Metadata } from "next";
import { UserDetailView } from "@/components/users/user-detail-view";

export const metadata: Metadata = {
  title: "User Details",
  description:
    "Inspect customer profile details, saved delivery addresses, multi-currency order history, and account blocking controls.",
};

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserDetailView userId={id} />;
}
