import Image from "next/image";
import { Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CategoryThumbnailProps {
  mobileImageUrl?: string | null;
  desktopImageUrl?: string | null;
  name: string;
  size?: "sm" | "md";
}

export function CategoryThumbnail({
  mobileImageUrl,
  desktopImageUrl,
  name,
  size = "md",
}: CategoryThumbnailProps) {
  const previewUrl = mobileImageUrl || desktopImageUrl || null;

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background",
        size === "sm" ? "size-10" : "size-11"
      )}
      title={
        mobileImageUrl && desktopImageUrl
          ? "Mobile (1:1) & Desktop (4:1) images uploaded"
          : mobileImageUrl
            ? "Mobile (1:1) image uploaded"
            : desktopImageUrl
              ? "Desktop (4:1) banner uploaded"
              : "No category images uploaded"
      }
    >
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt={name}
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        <ImageIcon
          className="size-4 text-muted-foreground/55"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function CategoryMediaStatusBadges({
  mobileImageUrl,
  desktopImageUrl,
}: {
  mobileImageUrl?: string | null;
  desktopImageUrl?: string | null;
}) {
  if (!mobileImageUrl && !desktopImageUrl) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1 pt-0.5">
      {mobileImageUrl ? (
        <Badge
          variant="muted"
          className="px-1.5 py-0 text-[0.625rem] font-medium"
        >
          1:1 Mobile
        </Badge>
      ) : null}
      {desktopImageUrl ? (
        <Badge
          variant="muted"
          className="px-1.5 py-0 text-[0.625rem] font-medium"
        >
          4:1 Desktop
        </Badge>
      ) : null}
    </div>
  );
}
