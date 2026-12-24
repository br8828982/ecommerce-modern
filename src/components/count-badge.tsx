import { cn } from "@/lib/utils";

/** Shared count badge (cart/wishlist/tab pending counts) — one style, 99+ cap. */
export function CountBadge({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={cn(
      "flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] leading-none font-bold text-white",
      className)}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
