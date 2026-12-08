import { Suspense } from "react";
import type { Metadata } from "next";
import { ReviewsManager } from "@/components/reviews/reviews-manager";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Ratings & Reviews",
};

export default function ReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading reviews workspace">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <ReviewsManager />
    </Suspense>
  );
}
