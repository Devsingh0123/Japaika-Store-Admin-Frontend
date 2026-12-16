export interface UploadGuideline {
  recommendedDimensions: string;
  aspectRatio: string;
  formats: string;
  maxSize: string;
  note?: string;
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(
  file: File,
  subject = "Image"
): string | null {
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return `${subject} must be a JPEG, PNG, WebP, or AVIF file.`;
  }

  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return `${subject} size must not exceed 5 MB.`;
  }

  return null;
}

export const UPLOAD_SPECS = {
  categoryMobileImage: {
    recommendedDimensions: "1200 × 1200 px",
    aspectRatio: "1:1 square",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
    note: "Shown on homepage category cards and mobile category pages.",
  },
  categoryDesktopImage: {
    recommendedDimensions: "1920 × 480 px",
    aspectRatio: "4:1 wide landscape banner",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
    note: "Used as the full-width desktop category banner. Keep the main subject centered.",
  },
  bannerHeroDesktop: {
    recommendedDimensions: "1920 × 840 px",
    aspectRatio: "16:7 wide landscape",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
  },
  bannerPromoDesktop: {
    recommendedDimensions: "1600 × 600 px",
    aspectRatio: "8:3 wide landscape",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
  },
  bannerMobile: {
    recommendedDimensions: "800 × 1000 px",
    aspectRatio: "4:5 portrait",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
    note: "Optional mobile crop; falls back to desktop image if omitted.",
  },
  productMedia: {
    recommendedDimensions: "1200 × 1200 px",
    aspectRatio: "1:1 square (images)",
    formats: "JPEG, PNG, WebP, AVIF · MP4, WebM",
    maxSize: "5 MB (images) · 20 MB (videos)",
    note: "Up to 10 items per product; at least 1 image is required to publish.",
  },
  productCertificate: {
    recommendedDimensions: "1200 × 1600 px",
    aspectRatio: "3:4 portrait or A4",
    formats: "JPEG, PNG, WebP, AVIF, PDF",
    maxSize: "5 MB",
  },
  reviewImage: {
    recommendedDimensions: "1200 × 1200 px",
    aspectRatio: "1:1 or 4:3",
    formats: "JPEG, PNG, WebP, AVIF",
    maxSize: "5 MB",
    note: "Up to 5 customer photos per review.",
  },
} as const satisfies Record<string, UploadGuideline>;
