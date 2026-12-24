import { Badge } from "@/components/ui/badge";
export function StatusBadge({ status }: { status: string }) {
  const variant = ["delivered", "active", "approved", "paid", "verified"].includes(status) ? "default"
    : ["rejected", "cancelled", "suspended", "delivery_failed"].includes(status) ? "destructive"
    : ["pending"].includes(status) ? "secondary" : "outline";
  return <Badge variant={variant as any}>{status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</Badge>;
}
