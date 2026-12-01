"use client";

import { AccessDenied } from "@/components/auth/access-denied";
import { ProductEditor } from "@/components/products/editor/product-editor";
import { useAuth } from "@/hooks/use-auth";

export default function NewProductPage() {
  const { hasPermission } = useAuth();

  if (!hasPermission("products:create")) {
    return (
      <AccessDenied
        title="Product creation restricted"
        description="You need the products:create permission to create new products in the Japaika catalog."
        requiredPermissions={["products:create"]}
      />
    );
  }

  return <ProductEditor mode="create" />;
}
