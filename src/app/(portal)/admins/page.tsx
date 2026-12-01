import type { Metadata } from "next";
import { AdminsManager } from "@/components/admins/admins-manager";

export const metadata: Metadata = {
  title: "Admin Management",
  description:
    "Manage portal administrator accounts, three-tier roles, explicit permissions, and active sessions.",
};

export default function AdminsPage() {
  return <AdminsManager />;
}
