"use client";
import Image from "next/image";
import { Package } from "lucide-react";
import { blurDataURL } from "@/lib/demo-images";
import { cn } from "@/lib/utils";

/**
 * Product image with next/image: sized AVIF/WebP variants, lazy by default,
 * blur placeholder for bundled demo photos, clean gradient + icon fallback.
 * Parent must be `relative` with a fixed aspect ratio (no layout shift).
 */
export function ProductImage({ src, alt, sizes, priority = false, iconClassName = "size-14" }: {
  src?: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  iconClassName?: string;
}) {
  if (!src) return <Package className={cn("text-teal-700/40", iconClassName)} aria-hidden />;
  const blur = blurDataURL(src);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : "lazy"}
      placeholder={blur ? "blur" : "empty"}
      blurDataURL={blur}
      className="object-cover"
    />
  );
}
