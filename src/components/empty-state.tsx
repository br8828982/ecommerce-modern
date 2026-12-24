import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared empty / not-found state — dashed box, consistent everywhere. */
export function EmptyState({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-dashed p-10 text-center text-muted-foreground", className)}>
      {children}
    </div>
  );
}
