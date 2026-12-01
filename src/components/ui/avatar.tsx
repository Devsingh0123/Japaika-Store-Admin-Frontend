import type { ComponentProps } from "react";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

interface AvatarProps extends ComponentProps<"span"> {
  name: string;
  size?: "sm" | "md";
}

function Avatar({ name, size = "md", className, ...props }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-brand/25 bg-brand-muted font-semibold text-foreground select-none",
        size === "sm" ? "size-7 text-[0.6875rem]" : "size-8 text-xs",
        className
      )}
      {...props}
    >
      {getInitials(name, "A")}
    </span>
  );
}

export { Avatar };
