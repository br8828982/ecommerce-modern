"use client";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * True only once `active` has stayed true for `delay` ms. Used to show
 * skeletons only when a fetch is actually slow (>150ms), so fast/cached
 * switches never flicker.
 */
export function useDelayedFlag(active: boolean, delay = 150) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!active) {
      setShown(false);
      return;
    }
    const id = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(id);
  }, [active, delay]);
  return shown;
}

/** Skeleton mirroring ProductCard's layout (image, title, price, button). */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="h-full overflow-hidden rounded-xl border border-border/60 bg-card">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3 sm:p-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="mt-1 h-5 w-1/2" />
        <Skeleton className="h-3 w-1/4" />
        <div className="mt-2 flex gap-2">
          <Skeleton className="h-11 min-w-0 flex-1" />
          <Skeleton className="size-10 shrink-0" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      data-testid="product-skeleton-grid"
      className={cn("grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4", className)}
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
