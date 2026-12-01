import type { Metadata } from "next";
import { OrdersManager } from "@/components/orders/orders-manager";

export const metadata: Metadata = {
  title: "Orders",
  description:
    "Monitor storefront orders, advance fulfillment states, attach courier AWB tracking, reconcile payments, and process refunds.",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const { userId } = await searchParams;
  return <OrdersManager initialUserId={userId} />;
}
