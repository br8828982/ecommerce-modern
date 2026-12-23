"use client";
import { use } from "react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { api } from "@/lib/client";
import { money, cn } from "@/lib/utils";
const steps = ["confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered"];
export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading } = useQuery({ queryKey: ["order", id], queryFn: () => api(`/api/orders/${id}`) });
  const qc = useQueryClient();
  const [returnReason, setReturnReason] = useState<Record<string, string>>({});
  const requestReturn = useMutation({
    mutationFn: (itemId: string) => api("/api/returns", { method: "POST",
      body: JSON.stringify({ orderItemId: itemId, reason: returnReason[itemId] || "Changed mind" }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["returns"] }); toast.success("Return requested"); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  const o = data?.order;
  if (!o) return <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">Order not found.</div>;
  const addr = JSON.parse(o.addressJson);
  const current = Math.max(0, steps.indexOf(o.status));
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 min-w-0">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold break-all">Order {o.orderNumber}</h1>
        <StatusBadge status={o.status} />
        <span className="text-sm text-muted-foreground">{o.paymentMethod.toUpperCase()} · {o.paymentStatus}</span>
        <Button asChild size="sm" variant="outline" className="ml-auto">
          <a href={`/api/orders/${o.id}/invoice`} target="_blank" rel="noopener">Download invoice</a></Button>
      </div>
      <Card><CardHeader><CardTitle>Tracking</CardTitle></CardHeader>
        <CardContent>
          <ol className="flex flex-wrap gap-x-6 gap-y-3">
            {steps.map((s, i) => (
              <li key={s} className={cn("flex items-center gap-2 text-sm", i <= current ? "font-semibold text-primary" : "text-muted-foreground")}>
                {i <= current ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
                {s.replace(/_/g, " ")}
              </li>
            ))}
          </ol>
          {o.shipments?.map((sh: any) => (
            <div key={sh.id} className="mt-4 rounded-lg border p-3 text-sm">
              <p><strong>{sh.carrier}</strong>{sh.awb ? ` · AWB ${sh.awb}` : ""} · <StatusBadge status={sh.status} /></p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                {sh.events.map((e: any) => <li key={e.id}>{new Date(e.createdAt).toLocaleString("en-IN")} — {e.message ?? e.status}{e.location ? ` (${e.location})` : ""}</li>)}
              </ul>
            </div>
          ))}
        </CardContent></Card>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px] min-w-0">
        <div className="min-w-0">
          <Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Price</TableHead><TableHead>GST</TableHead><TableHead>Total</TableHead><TableHead>Fulfilment</TableHead><TableHead>Return</TableHead></TableRow></TableHeader>
            <TableBody>{o.items.map((i: any) => (
              <TableRow key={i.id}>
                <TableCell className="whitespace-normal min-w-40"><span className="font-medium">{i.productName}</span><span className="block text-xs text-muted-foreground">{i.sku}</span></TableCell>
                <TableCell>{i.qty}</TableCell><TableCell>{money(i.unitPricePaise)}</TableCell>
                <TableCell>{money(i.lineTaxPaise)}</TableCell><TableCell>{money(i.lineTotalPaise)}</TableCell>
                <TableCell><StatusBadge status={i.fulfilmentStatus} /></TableCell>
                <TableCell><div className="flex min-w-44 gap-1">
                  <Input className="h-8" placeholder="Reason" value={returnReason[i.id] ?? ""}
                    onChange={(e) => setReturnReason({ ...returnReason, [i.id]: e.target.value })} />
                  <Button size="sm" variant="outline" disabled={requestReturn.isPending}
                    onClick={() => requestReturn.mutate(i.id)}>Return</Button>
                </div></TableCell>
              </TableRow>))}
            </TableBody></Table>
        </div>
        <div className="space-y-5 min-w-0">
          <Card><CardHeader><CardTitle>Bill</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(o.subtotalPaise)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>−{money(o.discountPaise)}</span></div>
              <div className="flex justify-between"><span>GST (included)</span><span>{money(o.taxPaise)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{o.shippingPaise ? money(o.shippingPaise) : "Free"}</span></div>
              <Separator />
              <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money(o.totalPaise)}</span></div>
            </CardContent></Card>
          <Card><CardHeader><CardTitle>Delivery address</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">{addr.name}</p>
              <p>{addr.line1}{addr.line2 ? ", " + addr.line2 : ""}, {addr.city}, {addr.state} — {addr.pincode}</p>
              <p>{addr.phone} · {o.email}</p>
            </CardContent></Card>
        </div>
      </div>
    </motion.div>
  );
}
