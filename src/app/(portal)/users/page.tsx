import type { Metadata } from "next";
import { UsersManager } from "@/components/users/users-manager";

export const metadata: Metadata = {
  title: "Users",
  description:
    "Manage storefront customer accounts, inspect order history and saved addresses, edit contact details, and block or unblock accounts.",
};

export default function UsersPage() {
  return <UsersManager />;
}
