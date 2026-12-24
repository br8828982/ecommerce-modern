"use client";
import { CountBadge } from "@/components/count-badge";
import { formatDate, formatDateTime } from "@/lib/format";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LoginButton } from "@/components/auth-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { useMe } from "@/components/header";
import { api } from "@/lib/client";
import { money } from "@/lib/utils";

function ApplyForm() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ businessName: "", gstin: "", pan: "", storeDescription: "" });
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });
  const apply = useMutation({
    mutationFn: () => api("/api/seller/apply", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["me"] }); toast.success("Seller application submitted"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Card className="mx-auto max-w-md"><CardHeader><CardTitle>Become a seller</CardTitle></CardHeader>
      <CardContent><form className="space-y-3" onSubmit={(e) => { e.preventDefault(); apply.mutate(); }}>
        <div><Label htmlFor="sell-business-store-name-1">Business / store name</Label><Input id="sell-business-store-name-1" value={form.businessName} onChange={set("businessName")} required /></div>
        <div><Label htmlFor="sell-gstin-optional-2">GSTIN (optional)</Label><Input id="sell-gstin-optional-2" value={form.gstin} onChange={set("gstin")} /></div>
        <div><Label htmlFor="sell-pan-optional-3">PAN (optional)</Label><Input id="sell-pan-optional-3" value={form.pan} onChange={set("pan")} /></div>
        <div><Label htmlFor="sell-store-description-4">Store description</Label><Textarea id="sell-store-description-4" value={form.storeDescription} onChange={set("storeDescription")} /></div>
        <Button className="w-full" size="lg" disabled={apply.isPending}>Apply to sell</Button>
        <p className="text-xs text-muted-foreground">Your store goes live after super-admin approval.</p>
      </form></CardContent></Card>
  );
}

function SellerDashboard() {
  const qc = useQueryClient();
  const products = useQuery({ queryKey: ["seller-products"], queryFn: () => api("/api/seller/products") });
  const inventory = useQuery({ queryKey: ["seller-inventory"], queryFn: () => api("/api/seller/inventory") });
  const orders = useQuery({ queryKey: ["seller-orders"], queryFn: () => api("/api/seller/orders"),
    refetchInterval: 30_000, refetchOnWindowFocus: true });
  const pendingOrders = orders.data?.items?.filter((i: any) => ["pending", "processing", "packed"].includes(i.fulfilmentStatus)).length ?? 0;
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api("/api/categories") });
  const earnings = useQuery({ queryKey: ["seller-earnings"], queryFn: () => api("/api/seller/earnings") });
  const [form, setForm] = useState({ name: "", description: "", price: "", mrp: "", sku: "", categoryId: "" });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  useEffect(() => {
    if (!imageFile) { setImagePreview(""); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [ship, setShip] = useState<Record<string, { carrier: string; awb: string }>>({});
  const invalidate = () => { qc.invalidateQueries({ queryKey: ["seller-products"] }); qc.invalidateQueries({ queryKey: ["seller-inventory"] }); qc.invalidateQueries({ queryKey: ["seller-orders"] }); };
  const create = useMutation({
    mutationFn: async () => {
      let imageUrl: string | undefined;
      if (imageFile) {
        const fd = new FormData();
        fd.append("file", imageFile);
        const res = await fetch("/api/seller/upload", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message ?? "Image upload failed");
        imageUrl = data.imageUrl;
      }
      return api("/api/seller/products", { method: "POST", body: JSON.stringify({
        name: form.name, description: form.description || undefined, sku: form.sku, imageUrl,
        categoryId: form.categoryId || undefined,
        pricePaise: Math.round(parseFloat(form.price) * 100), mrpPaise: Math.round(parseFloat(form.mrp || form.price) * 100) }) });
    },
    onSuccess: () => { invalidate(); toast.success("Product submitted for approval"); setForm({ name: "", description: "", price: "", mrp: "", sku: "", categoryId: "" }); setImageFile(null); },
    onError: (e: Error) => toast.error(e.message),
  });
  const setStockMut = useMutation({
    mutationFn: (v: any) => api("/api/seller/inventory", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => { invalidate(); toast.success("Stock updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const fulfil = useMutation({
    mutationFn: (v: any) => api("/api/seller/orders", { method: "PATCH", body: JSON.stringify(v) }),
    onSuccess: () => { invalidate(); toast.success("Fulfilment updated"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const shipment = useMutation({
    mutationFn: (v: any) => api("/api/seller/shipments", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => { invalidate(); toast.success("Shipment created"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const warehouseId = inventory.data?.warehouses?.[0]?.id;
  return (
    <Tabs defaultValue="products">
      <TabsList><TabsTrigger value="products">Products</TabsTrigger><TabsTrigger value="inventory">Inventory</TabsTrigger><TabsTrigger value="orders">Orders{pendingOrders > 0 &&
        <CountBadge count={pendingOrders} className="ml-1.5" />}</TabsTrigger><TabsTrigger value="earnings">Earnings</TabsTrigger></TabsList>
      <TabsContent value="products" className="space-y-5 pt-3 min-w-0">
        <Card><CardHeader><CardTitle>Add product</CardTitle></CardHeader>
          <CardContent><form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
            <div><Label htmlFor="sell-name-5">Name</Label><Input id="sell-name-5" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><Label htmlFor="sell-sku-6">SKU</Label><Input id="sell-sku-6" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required /></div>
            <div><Label htmlFor="sell-price-7">Price ₹</Label><Input id="sell-price-7" type="number" step="0.01" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
            <div><Label htmlFor="sell-mrp-8">MRP ₹</Label><Input id="sell-mrp-8" type="number" step="0.01" min="1" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} /></div>
            <div><Label>Category</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{cats.data?.categories?.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select></div>
            <div><Label htmlFor="sell-description-9">Description</Label><Input id="sell-description-9" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>Product image (JPEG/PNG/WebP, max 5 MB)</Label>
              <div className="flex items-center gap-3">
                {imagePreview && (
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-lg border">
                    <Image src={imagePreview} alt="Selected product" fill sizes="64px" unoptimized className="object-cover" />
                  </span>)}
                <Input type="file" accept="image/jpeg,image/png,image/webp" className="min-w-0"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Resized and converted to WebP on upload.</p>
            </div>
            <Button className="sm:col-span-2" disabled={create.isPending}>{create.isPending ? "Uploading…" : "Submit for approval"}</Button>
          </form></CardContent></Card>
        {products.isLoading ? <Skeleton className="h-40 w-full" /> : (
          <Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{products.data?.products?.map((p: any) => (
              <TableRow key={p.id}><TableCell className="whitespace-normal min-w-44"><span className="font-medium">{p.name}</span>
                <span className="block text-xs text-muted-foreground">{p.variants[0]?.sku}</span></TableCell>
                <TableCell>{money(p.pricePaise)}</TableCell><TableCell>{p.stock}</TableCell>
                <TableCell><StatusBadge status={p.status} /></TableCell></TableRow>))}
            </TableBody></Table>)}
      </TabsContent>
      <TabsContent value="inventory" className="pt-3 min-w-0">
        {!warehouseId && <p className="mb-3 text-sm text-muted-foreground">No warehouse yet — ask super-admin to create one.</p>}
        <Table><TableHeader><TableRow><TableHead>SKU</TableHead><TableHead>Product</TableHead><TableHead>On hand</TableHead><TableHead>Reserved</TableHead><TableHead>Set stock</TableHead></TableRow></TableHeader>
          <TableBody>{inventory.data?.variants?.map((v: any) => {
            const inv = v.inventory[0];
            return <TableRow key={v.id}><TableCell>{v.sku}</TableCell>
              <TableCell className="whitespace-normal min-w-40">{v.product.name}</TableCell>
              <TableCell>{inv?.onHand ?? 0}</TableCell><TableCell>{inv?.reserved ?? 0}</TableCell>
              <TableCell><div className="flex gap-2">
                <Input className="w-24" type="number" min="0" placeholder="Qty" value={stock[v.id] ?? ""}
                  onChange={(e) => setStock({ ...stock, [v.id]: e.target.value })} />
                <Button size="sm" disabled={!warehouseId} onClick={() => setStockMut.mutate({ variantId: v.id, warehouseId, onHand: parseInt(stock[v.id] || "0", 10) })}>Save</Button>
              </div></TableCell></TableRow>;
          })}</TableBody></Table>
      </TabsContent>
      <TabsContent value="orders" className="pt-3 min-w-0">
        <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Total</TableHead><TableHead>Fulfilment</TableHead><TableHead>Shipment (manual courier)</TableHead></TableRow></TableHeader>
          <TableBody>{orders.data?.items?.map((i: any) => (
            <TableRow key={i.id}>
              <TableCell>{i.order.orderNumber}</TableCell>
              <TableCell className="whitespace-normal min-w-40">{i.productName}</TableCell>
              <TableCell>{i.qty}</TableCell><TableCell>{money(i.lineTotalPaise)}</TableCell>
              <TableCell><Select value={i.fulfilmentStatus} onValueChange={(v) => fulfil.mutate({ itemId: i.id, fulfilmentStatus: v })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{["pending", "processing", "packed", "shipped", "out_for_delivery", "delivered"].map((s) =>
                  <SelectItem key={s} value={s} disabled={s === "pending"}>{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
              </Select></TableCell>
              <TableCell><div className="flex gap-2">
                <Input className="w-32" placeholder="Carrier" value={ship[i.orderId]?.carrier ?? ""}
                  onChange={(e) => setShip({ ...ship, [i.orderId]: { carrier: e.target.value, awb: ship[i.orderId]?.awb ?? "" } })} />
                <Input className="w-32" placeholder="AWB" value={ship[i.orderId]?.awb ?? ""}
                  onChange={(e) => setShip({ ...ship, [i.orderId]: { carrier: ship[i.orderId]?.carrier ?? "", awb: e.target.value } })} />
                <Button size="sm" onClick={() => shipment.mutate({ orderId: i.orderId, carrier: ship[i.orderId]?.carrier, awb: ship[i.orderId]?.awb || undefined })}>Create</Button>
              </div></TableCell>
            </TableRow>))}
          </TableBody></Table>
        <p className="mt-2 text-xs text-muted-foreground">Shiprocket auto-booking: awaiting credentials — manual courier entry works now.</p>
      </TabsContent>
    
      <TabsContent value="earnings" className="space-y-5 pt-3 min-w-0">
        <Card className="py-4"><CardContent className="px-4">
          <p className="text-xs text-muted-foreground">Unpaid payable (after commission)</p>
          <p className="text-2xl font-extrabold">{money(earnings.data?.payablePaise ?? 0)}</p>
        </CardContent></Card>
        <h3 className="font-bold">Settlements</h3>
        {earnings.data?.settlements?.length ? (
        <Table><TableHeader><TableRow><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Reference</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
          <TableBody>{earnings.data.settlements.map((s: any) => (
            <TableRow key={s.id}><TableCell>{money(s.amountPaise)}</TableCell>
              <TableCell><StatusBadge status={s.status} /></TableCell><TableCell>{s.reference ?? "—"}</TableCell>
              <TableCell>{formatDate(s.createdAt)}</TableCell></TableRow>))}
          </TableBody></Table>) : <p className="text-sm text-muted-foreground">No settlements yet.</p>}
        <h3 className="font-bold">Ledger</h3>
        {earnings.data?.ledger?.length ? (
        <Table><TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Amount</TableHead><TableHead>Description</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
          <TableBody>{earnings.data.ledger.map((e: any) => (
            <TableRow key={e.id}><TableCell>{e.type}</TableCell><TableCell>{money(e.amountPaise)}</TableCell>
              <TableCell className="whitespace-normal min-w-44">{e.description ?? "—"}</TableCell>
              <TableCell>{formatDateTime(e.createdAt)}</TableCell></TableRow>))}
          </TableBody></Table>) : <p className="text-sm text-muted-foreground">No earnings yet — ledger entries appear when orders are placed.</p>}
      </TabsContent>
</Tabs>
  );
}

export default function Sell() {
  const { data: me, isLoading } = useMe();
  const user = me?.user;
  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (!user) return <div className="rounded-xl border border-dashed p-12 text-center space-y-4">
    <p className="text-muted-foreground">Login to sell on My Store.</p><LoginButton /></div>;
  return (
    <div className="space-y-5 min-w-0">
      <h1 className="text-2xl font-bold">Sell</h1>
      {!user.seller ? <ApplyForm />
        : user.seller.status !== "approved"
          ? <Card><CardContent className="py-8 text-center text-muted-foreground">
              Your seller application for <strong className="text-foreground">{user.seller.businessName}</strong> is <StatusBadge status={user.seller.status} />.
              {user.seller.status === "pending" && " Super-admin approval is pending."}
            </CardContent></Card>
          : <SellerDashboard />}
    </div>
  );
}
